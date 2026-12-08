-- =============================================================================
-- Louvor Hub — agendamentos (rodar UMA VEZ no SQL Editor, depois do deploy da
-- Edge Function). Não é migration porque depende de segredos do seu projeto.
--
-- Antes:
--   1. Painel → Integrations: habilite "pg_cron" e "pg_net".
--   2. Gere um segredo qualquer (ex.: openssl rand -hex 32) e configure na função:
--        npx supabase secrets set CRON_SECRET=<segredo>
--        npx supabase functions deploy send-push --no-verify-jwt
--   3. Troque os dois valores abaixo e rode este arquivo.
-- =============================================================================

select vault.create_secret('https://SEU-PROJETO.supabase.co', 'louvorhub_project_url');
select vault.create_secret('COLE-AQUI-O-CRON_SECRET', 'louvorhub_cron_secret');

-- Chama a Edge Function send-push
create or replace function public.kick_push()
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'louvorhub_project_url') || '/functions/v1/send-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'louvorhub_cron_secret')
    ),
    body := '{}'::jsonb
  );
end;
$$;
revoke execute on function public.kick_push() from public, anon, authenticated;

-- Envio imediato quando surgem notificações (chat, escala, novo ensaio)
create or replace function public.kick_push_trigger()
returns trigger language plpgsql security definer set search_path = ''
as $$ begin perform public.kick_push(); return null; end; $$;

drop trigger if exists notifications_kick_push on public.notifications;
create trigger notifications_kick_push after insert on public.notifications
  for each statement execute function public.kick_push_trigger();

-- A cada minuto: cria lembretes e reenvia o que ficou pendente
select cron.schedule('louvorhub-lembretes', '* * * * *', $$ select public.enqueue_reminders(); $$);
select cron.schedule('louvorhub-push', '* * * * *', $$ select public.kick_push(); $$);
