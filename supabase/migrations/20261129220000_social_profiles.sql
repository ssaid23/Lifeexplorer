begin;
create table public.social_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 pseudo text not null check (char_length(btrim(pseudo)) between 1 and 24),
 avatar text not null default '🧭' check (char_length(avatar) <= 12),
 bio text not null default '' check (char_length(bio) <= 160),
 is_public boolean not null default false
);
create table public.event_visits (
 user_id uuid not null references auth.users(id) on delete cascade,
 event_id text not null check (char_length(event_id) between 1 and 255),
 title text not null check (char_length(title) between 1 and 150),
 event_date date,
 recorded_at timestamptz not null default now(),
 is_public boolean not null default false,
 primary key (user_id, event_id)
);
alter table public.social_profiles enable row level security;
alter table public.event_visits enable row level security;
revoke all on public.social_profiles, public.event_visits from public, anon, authenticated;
grant select on public.social_profiles, public.event_visits to anon, authenticated;
grant insert, update, delete on public.social_profiles, public.event_visits to authenticated;
create policy manage_profile on public.social_profiles for all to authenticated
 using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy read_public_profile on public.social_profiles for select to anon, authenticated
 using (is_public);
create policy manage_visits on public.event_visits for all to authenticated
 using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy read_public_visits on public.event_visits for select to anon, authenticated
 using (is_public and exists (
  select 1 from public.social_profiles p where p.user_id = event_visits.user_id and p.is_public
 ));
commit;
