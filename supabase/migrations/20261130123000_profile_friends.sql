begin;
create table public.profile_friendships (
 requester uuid not null references public.social_profiles(user_id) on delete cascade,
 recipient uuid not null references public.social_profiles(user_id) on delete cascade,
 accepted boolean not null default false,
 primary key (requester,recipient),
 check (requester <> recipient)
);
create unique index profile_friend_pair on public.profile_friendships(least(requester,recipient),greatest(requester,recipient));
alter table public.profile_friendships enable row level security;
revoke all on public.profile_friendships from public, anon, authenticated;

create function public.profile_friend_action(target uuid, action text) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid();
begin
 if actor is null or target is null or actor=target then raise exception 'Action indisponible'; end if;
 if action='request' then
  if not exists(select 1 from public.social_profiles where user_id=actor)
     or not exists(select 1 from public.social_profiles where user_id=target and is_public)
  then raise exception 'Profil indisponible'; end if;
  insert into public.profile_friendships(requester,recipient) values(actor,target) on conflict do nothing;
 elsif action='accept' then
  update public.profile_friendships set accepted=true where requester=target and recipient=actor;
 elsif action='remove' then
  delete from public.profile_friendships where (requester=actor and recipient=target) or (requester=target and recipient=actor);
 else
  raise exception 'Action inconnue';
 end if;
end;
$$;

create function public.profile_friends_home() returns jsonb
language sql stable security definer set search_path='' as $$
 with connexions as (
  select case when f.requester=auth.uid() then f.recipient else f.requester end as id,
         f.accepted, f.recipient=auth.uid() as incoming
  from public.profile_friendships f where f.requester=auth.uid() or f.recipient=auth.uid()
 ), activites as (
  select p.pseudo,v.title,v.event_date,v.recorded_at
  from connexions c join public.event_visits v on v.user_id=c.id
  join public.social_profiles p on p.user_id=c.id
  where c.accepted and p.is_public and v.is_public
  order by v.recorded_at desc limit 50
 )
 select jsonb_build_object(
  'people',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'pseudo',p.pseudo,'accepted',c.accepted,'incoming',c.incoming) order by p.pseudo)
   from connexions c join public.social_profiles p on p.user_id=c.id),'[]'::jsonb),
  'feed',coalesce((select jsonb_agg(to_jsonb(a) order by a.recorded_at desc) from activites a),'[]'::jsonb)
 );
$$;
revoke execute on function public.profile_friend_action(uuid,text),public.profile_friends_home() from public,anon,authenticated;
grant execute on function public.profile_friend_action(uuid,text),public.profile_friends_home() to authenticated;
commit;
