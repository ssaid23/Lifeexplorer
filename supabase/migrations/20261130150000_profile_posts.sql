begin;
alter table public.event_visits add column review text check (char_length(review)<=500);
create table public.profile_posts (
 id uuid primary key, user_id uuid not null references public.social_profiles(user_id) on delete cascade,
 caption text not null check (char_length(caption) between 1 and 800),
 photos integer not null check (photos between 1 and 4), is_public boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.profile_post_likes (
 post_id uuid references public.profile_posts(id) on delete cascade,
 user_id uuid references public.social_profiles(user_id) on delete cascade,
 primary key(post_id,user_id)
);
create table public.profile_post_comments (
 id uuid primary key default gen_random_uuid(), post_id uuid not null references public.profile_posts(id) on delete cascade,
 user_id uuid not null references public.social_profiles(user_id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 1 and 500), created_at timestamptz not null default now()
);
alter table public.profile_posts enable row level security;
alter table public.profile_post_likes enable row level security;
alter table public.profile_post_comments enable row level security;
grant select on public.profile_posts,public.profile_post_likes,public.profile_post_comments to anon,authenticated;
grant insert,delete on public.profile_posts,public.profile_post_likes,public.profile_post_comments to authenticated;
grant update(is_public) on public.profile_posts to authenticated;
create policy own_posts on public.profile_posts for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy public_posts on public.profile_posts for select to anon,authenticated using(is_public and exists(select 1 from public.social_profiles p where p.user_id=profile_posts.user_id and p.is_public));
create policy read_likes on public.profile_post_likes for select to anon,authenticated using(exists(select 1 from public.profile_posts p where p.id=post_id));
create policy put_likes on public.profile_post_likes for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from public.profile_posts p where p.id=post_id and (p.is_public or p.user_id=auth.uid())));
create policy remove_likes on public.profile_post_likes for delete to authenticated using(user_id=auth.uid());
create policy read_comments on public.profile_post_comments for select to anon,authenticated using(exists(select 1 from public.profile_posts p where p.id=post_id));
create policy put_comments on public.profile_post_comments for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from public.profile_posts p where p.id=post_id and (p.is_public or p.user_id=auth.uid())));
create policy remove_comments on public.profile_post_comments for delete to authenticated using(user_id=auth.uid());
create policy own_post_media on storage.objects for all to authenticated
 using(bucket_id='profile-photos' and name ~ ('^' || auth.uid()::text || '/posts/[a-f0-9-]{36}/[0-3]$'))
 with check(bucket_id='profile-photos' and name ~ ('^' || auth.uid()::text || '/posts/[a-f0-9-]{36}/[0-3]$'));
create policy public_post_media on storage.objects for select to anon,authenticated
 using(bucket_id='profile-photos' and exists(select 1 from public.profile_posts p where p.is_public and p.user_id::text=split_part(name,'/',1) and split_part(name,'/',2)='posts' and p.id::text=split_part(name,'/',3)));
commit;
