begin;
alter table public.event_visits add column if not exists review text check(char_length(review)<=500);
create table if not exists public.visit_photos (
 user_id uuid not null, event_id text not null,
 id uuid not null default gen_random_uuid(),
 primary key(user_id,event_id,id),
 foreign key(user_id,event_id) references public.event_visits(user_id,event_id) on delete cascade
);
alter table public.visit_photos enable row level security;
grant select on public.visit_photos to anon,authenticated;
grant insert,delete on public.visit_photos to authenticated;
create policy manage_visit_photos on public.visit_photos for all to authenticated
 using (user_id=auth.uid()) with check(user_id=auth.uid());
create policy public_visit_photos on public.visit_photos for select to anon,authenticated
 using(exists(select 1 from public.event_visits v where v.user_id=visit_photos.user_id and v.event_id=visit_photos.event_id and v.is_public));
create policy own_visit_media on storage.objects for all to authenticated
 using(bucket_id='profile-photos' and name ~ ('^' || auth.uid()::text || '/visits/[a-f0-9-]{36}$'))
 with check(bucket_id='profile-photos' and name ~ ('^' || auth.uid()::text || '/visits/[a-f0-9-]{36}$'));
create policy public_visit_media on storage.objects for select to anon,authenticated
 using(bucket_id='profile-photos' and exists (
 select 1 from public.visit_photos p where p.user_id::text=split_part(name,'/',1) and split_part(name,'/',2)='visits' and p.id::text=split_part(name,'/',3)
 ));
notify pgrst,'reload schema';
commit;