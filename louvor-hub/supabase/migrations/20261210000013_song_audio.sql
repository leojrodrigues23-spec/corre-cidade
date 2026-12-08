-- =============================================================================
-- Louvor Hub — áudio de referência das músicas
--   Bucket privado "song-audio". Caminho: "<ministry_id>/<song_id>/<arquivo>".
--   Membros do ministério ouvem; líderes enviam, trocam e apagam.
--   audio_offset_ms: onde cai o 1º tempo no áudio (para o metrônomo bater junto).
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('song-audio', 'song-audio', false, 40 * 1024 * 1024,
        array['audio/mp4', 'audio/x-m4a', 'audio/m4a', 'audio/aac', 'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/webm'])
on conflict (id) do nothing;

create policy "membros ouvem o áudio das músicas" on storage.objects
  for select to authenticated
  using (bucket_id = 'song-audio' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy "líderes enviam áudio das músicas" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'song-audio' and public.is_leader(((storage.foldername(name))[1])::uuid));
create policy "líderes trocam áudio das músicas" on storage.objects
  for update to authenticated
  using (bucket_id = 'song-audio' and public.is_leader(((storage.foldername(name))[1])::uuid));
create policy "líderes apagam áudio das músicas" on storage.objects
  for delete to authenticated
  using (bucket_id = 'song-audio' and public.is_leader(((storage.foldername(name))[1])::uuid));

alter table public.songs
  add column audio_path text,
  add column audio_offset_ms integer not null default 0,
  add constraint songs_audio_path_ministry check (
    audio_path is null or (length(audio_path) <= 300 and audio_path like ministry_id::text || '/%')
  ),
  add constraint songs_audio_offset_range check (audio_offset_ms between 0 and 60000);
