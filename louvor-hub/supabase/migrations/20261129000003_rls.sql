-- =============================================================================
-- Louvor Hub — Row Level Security (todas as tabelas)
--   membro : vê tudo do ministério, confirma a própria presença, usa o chat
--   líder  : + cria ensaios, edita setlist, escala e cifras
--   admin  : + gerencia papéis e o ministério
-- =============================================================================
alter table public.ministries            enable row level security;
alter table public.profiles              enable row level security;
alter table public.ministry_members      enable row level security;
alter table public.songs                 enable row level security;
alter table public.rehearsals            enable row level security;
alter table public.rehearsal_songs       enable row level security;
alter table public.rehearsal_roles       enable row level security;
alter table public.messages              enable row level security;
alter table public.message_reads         enable row level security;
alter table public.notification_settings enable row level security;
alter table public.push_tokens           enable row level security;

-- ministries -----------------------------------------------------------------
-- (criação e entrada só pelas RPCs create_ministry / join_ministry)
create policy "membros veem o ministério" on public.ministries
  for select to authenticated using (public.is_member(id));
create policy "admin edita o ministério" on public.ministries
  for update to authenticated using (public.is_admin(id)) with check (public.is_admin(id));
create policy "admin exclui o ministério" on public.ministries
  for delete to authenticated using (public.is_admin(id));

-- profiles -------------------------------------------------------------------
create policy "ver o próprio perfil e o da equipe" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or public.shares_ministry(id));
create policy "editar o próprio perfil" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ministry_members -----------------------------------------------------------
create policy "membros veem a equipe" on public.ministry_members
  for select to authenticated using (public.is_member(ministry_id));
create policy "editar a si mesmo ou (líder) a equipe" on public.ministry_members
  for update to authenticated
  using (profile_id = (select auth.uid()) or public.is_leader(ministry_id))
  with check (profile_id = (select auth.uid()) or public.is_leader(ministry_id));
create policy "sair ou (admin) remover" on public.ministry_members
  for delete to authenticated
  using (profile_id = (select auth.uid()) or public.is_admin(ministry_id));

-- songs ----------------------------------------------------------------------
create policy "membros veem o repertório" on public.songs
  for select to authenticated using (public.is_member(ministry_id));
create policy "líder cadastra música" on public.songs
  for insert to authenticated with check (public.is_leader(ministry_id));
create policy "líder edita música" on public.songs
  for update to authenticated using (public.is_leader(ministry_id)) with check (public.is_leader(ministry_id));
create policy "líder exclui música" on public.songs
  for delete to authenticated using (public.is_leader(ministry_id));

-- rehearsals -----------------------------------------------------------------
create policy "membros veem ensaios" on public.rehearsals
  for select to authenticated using (public.is_member(ministry_id));
create policy "líder cria ensaio" on public.rehearsals
  for insert to authenticated with check (public.is_leader(ministry_id));
create policy "líder edita ensaio" on public.rehearsals
  for update to authenticated using (public.is_leader(ministry_id)) with check (public.is_leader(ministry_id));
create policy "líder exclui ensaio" on public.rehearsals
  for delete to authenticated using (public.is_leader(ministry_id));

-- rehearsal_songs ------------------------------------------------------------
create policy "membros veem o setlist" on public.rehearsal_songs
  for select to authenticated using (public.can_access_rehearsal(rehearsal_id));
create policy "líder monta o setlist" on public.rehearsal_songs
  for insert to authenticated
  with check (
    public.is_leader(public.rehearsal_ministry(rehearsal_id))
    and exists (select 1 from public.songs s where s.id = song_id and s.ministry_id = public.rehearsal_ministry(rehearsal_id))
  );
create policy "líder edita o setlist" on public.rehearsal_songs
  for update to authenticated
  using (public.is_leader(public.rehearsal_ministry(rehearsal_id)))
  with check (public.is_leader(public.rehearsal_ministry(rehearsal_id)));
create policy "líder remove do setlist" on public.rehearsal_songs
  for delete to authenticated using (public.is_leader(public.rehearsal_ministry(rehearsal_id)));

-- rehearsal_roles (escala) -----------------------------------------------------
create policy "membros veem a escala" on public.rehearsal_roles
  for select to authenticated using (public.can_access_rehearsal(rehearsal_id));
create policy "líder cria funções" on public.rehearsal_roles
  for insert to authenticated with check (public.is_leader(public.rehearsal_ministry(rehearsal_id)));
-- o trigger guard_rehearsal_role_update limita o membro a mudar só o próprio status
create policy "líder escala; membro responde" on public.rehearsal_roles
  for update to authenticated
  using (public.is_leader(public.rehearsal_ministry(rehearsal_id)) or member_id = (select auth.uid()))
  with check (public.can_access_rehearsal(rehearsal_id));
create policy "líder remove funções" on public.rehearsal_roles
  for delete to authenticated using (public.is_leader(public.rehearsal_ministry(rehearsal_id)));

-- messages -------------------------------------------------------------------
create policy "membros leem o chat" on public.messages
  for select to authenticated using (public.can_access_rehearsal(rehearsal_id));
create policy "membros escrevem no chat" on public.messages
  for insert to authenticated
  with check (author_id = (select auth.uid()) and public.can_access_rehearsal(rehearsal_id));
create policy "autor ou líder apaga mensagem" on public.messages
  for delete to authenticated
  using (author_id = (select auth.uid()) or public.is_leader(public.rehearsal_ministry(rehearsal_id)));

-- message_reads --------------------------------------------------------------
create policy "membros veem leituras" on public.message_reads
  for select to authenticated using (public.can_access_rehearsal(rehearsal_id));
create policy "marcar como lida" on public.message_reads
  for insert to authenticated
  with check (profile_id = (select auth.uid()) and public.can_access_rehearsal(rehearsal_id));

-- notification_settings / push_tokens: só o dono ------------------------------
create policy "dono lê preferências" on public.notification_settings
  for select to authenticated using (profile_id = (select auth.uid()));
create policy "dono cria preferências" on public.notification_settings
  for insert to authenticated with check (profile_id = (select auth.uid()));
create policy "dono altera preferências" on public.notification_settings
  for update to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));

create policy "dono gerencia tokens" on public.push_tokens
  for all to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));

-- O papel anon não acessa nada
revoke all on all tables in schema public from anon;
