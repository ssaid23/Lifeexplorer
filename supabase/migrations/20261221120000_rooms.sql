begin;
create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  event_id text not null check (char_length(event_id) between 1 and 255),
  event_date date not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 3 and 60),
  meeting text not null check (char_length(btrim(meeting)) between 3 and 100),
  capacity int not null default 4 check (capacity between 2 and 6),
  created_at timestamptz not null default now()
);
create table public.room_members (
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (room_id, user_id)
);
create table public.room_messages (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 300),
  created_at timestamptz not null default now()
);
create table public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  room_id uuid references public.rooms(id) on delete set null,
  reported_user uuid references auth.users(id) on delete set null,
  reason text not null check (char_length(reason) between 3 and 500),
  created_at timestamptz not null default now()
);
create table public.blocks (
  blocker_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  primary key (blocker_id, blocked_id), check (blocker_id <> blocked_id)
);
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.room_messages enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;
revoke all on public.rooms, public.room_members, public.room_messages, public.reports, public.blocks from public, anon, authenticated;
grant select, delete on public.rooms to authenticated;
grant select on public.room_members to authenticated;
grant select, insert on public.room_messages to authenticated;
grant insert on public.reports to authenticated;
grant select, insert, delete on public.blocks to authenticated;

create function public.is_member(r uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.room_members m where m.room_id = r and m.user_id = auth.uid()) $$;

create function public.blocked_with(other uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.blocks b where (b.blocker_id = auth.uid() and b.blocked_id = other) or (b.blocker_id = other and b.blocked_id = auth.uid())) $$;

create policy rooms_read on public.rooms for select to authenticated using (public.is_member(id) or not public.blocked_with(owner_id));
create policy rooms_delete on public.rooms for delete to authenticated using (owner_id = auth.uid());
create policy members_read on public.room_members for select to authenticated using (public.is_member(room_id));
create policy messages_read on public.room_messages for select to authenticated using (public.is_member(room_id) and not public.blocked_with(user_id));
create policy messages_write on public.room_messages for insert to authenticated with check (user_id = auth.uid() and public.is_member(room_id));
create policy reports_write on public.reports for insert to authenticated with check (reporter_id = auth.uid() and room_id is not null and public.is_member(room_id));
create policy blocks_own on public.blocks for all to authenticated using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

create function public.create_room(p_event text, p_date date, p_name text, p_meeting text, p_capacity int)
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  if not exists(select 1 from public.social_profiles where user_id=auth.uid()) then raise exception 'Profil requis'; end if;
  if p_date < (now() at time zone 'Europe/Paris')::date then raise exception 'Date passée'; end if;
  insert into public.rooms(event_id, event_date, owner_id, name, meeting, capacity)
    values (p_event, p_date, auth.uid(), p_name, p_meeting, p_capacity) returning id into new_id;
  insert into public.room_members values (new_id, auth.uid());
  return new_id;
end $$;

create function public.join_room(p_room uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r public.rooms;
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  if not exists(select 1 from public.social_profiles where user_id=auth.uid()) then raise exception 'Profil requis'; end if;
  select * into r from public.rooms where id = p_room for update;
  if not found then raise exception 'Room introuvable'; end if;
  if r.event_date < (now() at time zone 'Europe/Paris')::date then raise exception 'Date passée'; end if;
  if exists(select 1 from public.room_members m where m.room_id = p_room and public.blocked_with(m.user_id)) then raise exception 'Room indisponible'; end if;
  if public.is_member(p_room) then return; end if;
  if (select count(*) from public.room_members where room_id = p_room) >= r.capacity then raise exception 'Room complète'; end if;
  insert into public.room_members values (p_room, auth.uid());
end $$;

create function public.leave_room(p_room uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  if exists(select 1 from public.rooms where id = p_room and owner_id = auth.uid()) then
    delete from public.rooms where id = p_room;
  else
    delete from public.room_members where room_id = p_room and user_id = auth.uid();
  end if;
end $$;

create function public.event_rooms(p_event text)
returns table(id uuid, name text, meeting text, event_date date, capacity int, members bigint, joined boolean)
language sql stable security definer set search_path = '' as $$
  select r.id, r.name, case when public.is_member(r.id) then r.meeting else null end, r.event_date, r.capacity,
    (select count(*) from public.room_members m where m.room_id = r.id), public.is_member(r.id)
  from public.rooms r
  where r.event_id = p_event and r.event_date >= (now() at time zone 'Europe/Paris')::date and not exists(select 1 from public.room_members m where m.room_id=r.id and public.blocked_with(m.user_id))
  order by r.event_date, r.created_at $$;

revoke select on public.rooms from authenticated;
grant select (id, event_id, event_date, owner_id, name, capacity, created_at) on public.rooms to authenticated;
revoke execute on function public.create_room(text,date,text,text,int), public.join_room(uuid), public.leave_room(uuid), public.event_rooms(text) from public, anon;
grant execute on function public.create_room(text,date,text,text,int), public.join_room(uuid), public.leave_room(uuid), public.event_rooms(text) to authenticated;
create index rooms_event_idx on public.rooms(event_id,event_date);
create index room_members_user_idx on public.room_members(user_id);
create index room_messages_room_date_idx on public.room_messages(room_id,created_at desc);
create index blocks_reverse_idx on public.blocks(blocked_id,blocker_id);

create function public.room_details(p_room uuid)
returns table(id uuid,name text,event_id text,owner_id uuid,event_date date,meeting text)
language sql stable security definer set search_path = '' as $$
  select r.id,r.name,r.event_id,r.owner_id,r.event_date,r.meeting
  from public.rooms r where r.id=p_room and public.is_member(r.id)
$$;
revoke execute on function public.room_details(uuid), public.is_member(uuid), public.blocked_with(uuid) from public, anon;
grant execute on function public.room_details(uuid), public.is_member(uuid), public.blocked_with(uuid) to authenticated;
commit;
