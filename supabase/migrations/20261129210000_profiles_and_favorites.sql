begin;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  age_band text check (age_band in ('18-20', '21-25', '26+')),
  interests text[] not null default '{}' check (cardinality(interests) <= 12),
  preferred_districts text[] not null default '{}' check (cardinality(preferred_districts) <= 20),
  max_budget_euros numeric(6,2) check (max_budget_euros >= 0)
);

create table public.event_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id text not null check (char_length(event_id) between 1 and 255),
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);

alter table public.profiles enable row level security;
alter table public.event_favorites enable row level security;

revoke all on public.profiles, public.event_favorites from public, anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, delete on public.event_favorites to authenticated;

create policy own_profile on public.profiles
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy own_favorites on public.event_favorites
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
