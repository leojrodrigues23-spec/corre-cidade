-- =============================================================================
-- Louvor Hub — Storage (fotos e áudios) e Realtime (chat)
-- =============================================================================

-- Buckets --------------------------------------------------------------------
-- chat-media: privado. Caminho: "<rehearsal_id>/<uuid>.<ext>"
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat-media', 'chat-media', false, 15 * 1024 * 1024,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'audio/m4a', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/mpeg', 'audio/webm']
)
on conflict (id) do nothing;

-- avatars: público. Caminho: "<user_id>/<arquivo>"
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 3 * 1024 * 1024, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Policies do chat-media
create policy "membros leem mídia do chat" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-media'
    and public.can_access_rehearsal(((storage.foldername(name))[1])::uuid)
  );
create policy "membros enviam mídia do chat" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat-media'
    and owner_id = (select auth.uid())::text
    and public.can_access_rehearsal(((storage.foldername(name))[1])::uuid)
  );
create policy "autor apaga a própria mídia" on storage.objects
  for delete to authenticated
  using (bucket_id = 'chat-media' and owner_id = (select auth.uid())::text);

-- Policies dos avatares
create policy "qualquer um vê avatares" on storage.objects
  for select using (bucket_id = 'avatars');
create policy "usuário envia o próprio avatar" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "usuário troca o próprio avatar" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "usuário apaga o próprio avatar" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Realtime -------------------------------------------------------------------
-- Novas mensagens, leituras e mudanças na escala chegam ao app em tempo real.
-- (Presença "online" e "digitando…" usam canais Presence/Broadcast, sem banco.)
do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
end $$;

alter publication supabase_realtime add table public.messages, public.message_reads, public.rehearsal_roles;
