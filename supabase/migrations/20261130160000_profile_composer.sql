begin;
alter table public.event_plans add column if not exists visit_date date;
alter table public.profile_posts add column if not exists title text check (char_length(title) <= 80);
alter table public.profile_posts drop constraint if exists profile_posts_photos_check;
alter table public.profile_posts add constraint profile_posts_photos_check check (photos between 0 and 4);
commit;
