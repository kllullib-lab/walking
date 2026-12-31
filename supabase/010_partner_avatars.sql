insert into storage.buckets (id,name,public) values ('partner-avatars','partner-avatars',true)
on conflict (id) do update set public=true;
alter table public.profiles add column if not exists avatar_url text;
drop policy if exists "partner avatars public read" on storage.objects;
create policy "partner avatars public read" on storage.objects for select using (bucket_id='partner-avatars');
drop policy if exists "partner avatars own insert" on storage.objects;
create policy "partner avatars own insert" on storage.objects for insert to authenticated with check (bucket_id='partner-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "partner avatars own update" on storage.objects;
create policy "partner avatars own update" on storage.objects for update to authenticated using (bucket_id='partner-avatars' and (storage.foldername(name))[1]=auth.uid()::text) with check (bucket_id='partner-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "partner avatars own delete" on storage.objects;
create policy "partner avatars own delete" on storage.objects for delete to authenticated using (bucket_id='partner-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
