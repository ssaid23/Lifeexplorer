begin;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('profile-photos','profile-photos',false,2097152,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "Gérer sa photo de profil" on storage.objects;
create policy "Gérer sa photo de profil" on storage.objects for all to authenticated
using (bucket_id='profile-photos' and name in ((select auth.uid())::text || '/avatar',(select auth.uid())::text || '/cover'))
with check (bucket_id='profile-photos' and name in ((select auth.uid())::text || '/avatar',(select auth.uid())::text || '/cover'));

create table public.profile_follows (
 follower uuid not null references public.social_profiles(user_id) on delete cascade,
 followed uuid not null references public.social_profiles(user_id) on delete cascade,
 primary key (follower,followed),
 check (follower <> followed)
);
create index on public.profile_follows(followed);
alter table public.profile_follows enable row level security;
revoke all on public.profile_follows from public, anon, authenticated;

create function public.profile_follow_stats(target uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
  'followers',(select count(*) from public.profile_follows where followed=target),
  'following',(select count(*) from public.profile_follows where follower=target),
  'follows',exists(select 1 from public.profile_follows where follower=auth.uid() and followed=target)
 ) where exists (select 1 from public.social_profiles where user_id=target and (is_public or user_id=auth.uid()));
$$;
create function public.set_profile_follow(target uuid,enabled boolean) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid();
begin
 if actor is null or actor=target then raise exception 'Action indisponible'; end if;
 if enabled then
  if not exists (select 1 from public.social_profiles where user_id=target and is_public)
     or not exists (select 1 from public.social_profiles where user_id=actor)
  then raise exception 'Profil indisponible'; end if;
  insert into public.profile_follows values (actor,target) on conflict do nothing;
 else
  delete from public.profile_follows where follower=actor and followed=target;
 end if;
end;
$$;
revoke execute on function public.profile_follow_stats(uuid), public.set_profile_follow(uuid,boolean) from public,anon,authenticated;
grant execute on function public.profile_follow_stats(uuid) to anon,authenticated;
grant execute on function public.set_profile_follow(uuid,boolean) to authenticated;
commit;
