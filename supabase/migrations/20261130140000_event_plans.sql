begin;
create table public.event_plans (
 user_id uuid not null references auth.users(id) on delete cascade,
 event_id text not null check (char_length(event_id) between 1 and 255),
 title text not null check (char_length(title) between 1 and 180),
 event_date date not null,
 is_public boolean not null default false,
 primary key (user_id,event_id)
);
alter table public.event_plans enable row level security;
revoke all on public.event_plans from public, anon, authenticated;
grant select on public.event_plans to anon,authenticated;
grant insert,update,delete on public.event_plans to authenticated;
create policy own_plans on public.event_plans for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy public_plans on public.event_plans for select to anon,authenticated
 using (is_public and exists(select 1 from public.social_profiles p where p.user_id=event_plans.user_id and p.is_public));
commit;
