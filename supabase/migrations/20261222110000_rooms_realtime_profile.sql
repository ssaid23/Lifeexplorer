begin;
create or replace function public.room_adult_declared()
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare dob_text text; dob date; today date := (now() at time zone 'Europe/Paris')::date;
begin
  if auth.uid() is null then return false; end if;
  select raw_user_meta_data->'lifeexplorer'->>'naissance' into dob_text from auth.users where id=auth.uid();
  if dob_text is null or dob_text !~ '^\d{4}-\d{2}-\d{2}$' then return false; end if;
  begin dob := dob_text::date; exception when others then return false; end;
  return dob <= (today - interval '18 years')::date and dob >= (today - interval '120 years')::date;
end $$;
revoke execute on function public.room_adult_declared() from public, anon;
grant execute on function public.room_adult_declared() to authenticated;
create or replace function public.create_room(p_event text, p_date date, p_name text, p_meeting text, p_capacity int)
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  if not public.room_adult_declared() then raise exception 'Date de naissance majeure requise'; end if;
  if not exists(select 1 from public.social_profiles where user_id=auth.uid()) then raise exception 'Profil requis'; end if;
  if p_date < (now() at time zone 'Europe/Paris')::date then raise exception 'Date passée'; end if;
  insert into public.rooms(event_id, event_date, owner_id, name, meeting, capacity)
    values (p_event, p_date, auth.uid(), p_name, p_meeting, p_capacity) returning id into new_id;
  insert into public.room_members values (new_id, auth.uid());
  return new_id;
end $$;
create or replace function public.join_room(p_room uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r public.rooms;
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  if not public.room_adult_declared() then raise exception 'Date de naissance majeure requise'; end if;
  if not exists(select 1 from public.social_profiles where user_id=auth.uid()) then raise exception 'Profil requis'; end if;
  select * into r from public.rooms where id = p_room for update;
  if not found then raise exception 'Room introuvable'; end if;
  if r.event_date < (now() at time zone 'Europe/Paris')::date then raise exception 'Date passée'; end if;
  if exists(select 1 from public.room_members m where m.room_id = p_room and public.blocked_with(m.user_id)) then raise exception 'Room indisponible'; end if;
  if public.is_member(p_room) then return; end if;
  if (select count(*) from public.room_members where room_id = p_room) >= r.capacity then raise exception 'Room complète'; end if;
  insert into public.room_members values (p_room, auth.uid());
end $$;
create or replace function public.available_rooms()
returns table(id uuid,name text,event_id text,event_date date,capacity int,members bigint)
language sql stable security definer set search_path = '' as $$
  select r.id,r.name,r.event_id,r.event_date,r.capacity, (select count(*) from public.room_members m where m.room_id=r.id)
  from public.rooms r
  where auth.uid() is not null and r.event_date >= (now() at time zone 'Europe/Paris')::date
    and not public.is_member(r.id)
    and (select count(*) from public.room_members m where m.room_id=r.id)<r.capacity
    and not exists(select 1 from public.room_members m where m.room_id=r.id and public.blocked_with(m.user_id))
  order by r.event_date,r.created_at limit 100;
$$;
revoke execute on function public.available_rooms() from public, anon;
grant execute on function public.available_rooms() to authenticated;
drop policy reports_write on public.reports;
create policy reports_write on public.reports for insert to authenticated with check (
  reporter_id=auth.uid() and room_id is not null and public.is_member(room_id)
  and (reported_user is null or exists(select 1 from public.room_members m where m.room_id=reports.room_id and m.user_id=reports.reported_user))
);
do $$ begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime')
     and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='room_messages') then
    alter publication supabase_realtime add table public.room_messages;
  end if;
end $$;
notify pgrst,'reload schema';
commit;
