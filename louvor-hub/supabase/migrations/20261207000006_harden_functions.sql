-- =============================================================================
-- Louvor Hub — endurecimento (apontado pelo Security Advisor do Supabase)
--   * Ninguém sem login executa funções do app pela API.
--   * Funções de trigger não são chamáveis por RPC.
--   * Usuários logados mantêm só o necessário: helpers usados nas policies
--     (respondem apenas sobre o próprio usuário) e as RPCs do app.
-- =============================================================================

-- Sem login: nenhuma função do app
revoke execute on all functions in schema public from public, anon;

-- Triggers: só o banco chama
revoke execute on function
  public.handle_new_user(),
  public.touch_updated_at(),
  public.create_default_roles(),
  public.guard_rehearsal_role_update(),
  public.guard_member_update(),
  public.fill_message_read(),
  public.notify_new_rehearsal(),
  public.notify_scheduled(),
  public.notify_chat_message()
from authenticated;

-- Fila de push e lembretes: só service_role / pg_cron
revoke execute on function public.enqueue_reminders(), public.pending_pushes(integer), public.skip_pushes_without_token(), public.generate_invite_code(text) from authenticated;

-- Usuários logados: helpers das policies + RPCs do app
grant execute on function
  public.is_member(uuid), public.is_leader(uuid), public.is_admin(uuid),
  public.rehearsal_ministry(uuid), public.shares_ministry(uuid), public.can_access_rehearsal(uuid),
  public.create_ministry(text, text, text), public.join_ministry(text), public.rotate_invite_code(uuid),
  public.reorder_setlist(uuid, uuid[]), public.add_to_setlist(uuid, uuid, text, text),
  public.unread_count(uuid), public.mark_messages_read(uuid[]),
  public.format_when(timestamptz, text), public.role_label(public.rehearsal_role_key)
to authenticated;

-- Funções criadas no futuro também nascem fechadas para quem não fez login
alter default privileges in schema public revoke execute on functions from public, anon;
