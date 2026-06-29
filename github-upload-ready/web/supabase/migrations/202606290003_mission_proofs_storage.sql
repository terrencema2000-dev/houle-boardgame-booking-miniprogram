-- S4 Storage setup for mission proof photos.
-- Bucket is private. Object paths must be: {mission_id}/{user_id}/{filename}

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'mission-proofs',
  'mission-proofs',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "mission proof participants can upload own files"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'mission-proofs'
    and (storage.foldername(name))[2] = auth.uid()::text
    and exists (
      select 1
      from public.mission_participants
      where mission_participants.mission_id::text = (storage.foldername(name))[1]
        and mission_participants.user_id = auth.uid()
    )
  );

create policy "mission proof participants and admins can read files"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'mission-proofs'
    and (
      public.is_admin()
      or exists (
        select 1
        from public.mission_participants
        where mission_participants.mission_id::text = (storage.foldername(name))[1]
          and mission_participants.user_id = auth.uid()
      )
    )
  );

create policy "mission proof uploaders can update own files"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'mission-proofs'
    and owner = auth.uid()
  )
  with check (
    bucket_id = 'mission-proofs'
    and owner = auth.uid()
  );

create policy "mission proof uploaders can delete own files"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'mission-proofs'
    and owner = auth.uid()
  );
