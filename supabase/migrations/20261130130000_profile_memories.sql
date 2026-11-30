begin;
create policy "Gérer ses photos de souvenirs" on storage.objects
for all to authenticated
using (bucket_id='profile-photos' and name ~ ('^' || (select auth.uid())::text || '/souvenirs/[0-9a-f-]{36}$'))
with check (bucket_id='profile-photos' and name ~ ('^' || (select auth.uid())::text || '/souvenirs/[0-9a-f-]{36}$'));
commit;
