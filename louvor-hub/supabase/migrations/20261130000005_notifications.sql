-- =============================================================================
-- Louvor Hub — notificações
--   Triggers escrevem em public.notifications (fila + histórico do app).
--   A Edge Function "send-push" envia o que estiver pendente via Expo Push
--   (agendada pelo pg_cron, ver supabase/cron.sql).
-- =============================================================================

alter table public.ministries add column timezone text not null default 'America/Sao_Paulo';

create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references public.profiles (id) on delete cascade,
  kind        text not null check (kind in ('new_rehearsal', 'scheduled', 'reminder', 'chat')),
  title       text not null,
  body        text not null,
  -- rota do app aberta ao tocar (ex.: /ensaio/<id>?aba=escala)
  url         text,
  -- evita duplicar o mesmo aviso (ex.: lembrete de um ensaio para uma pessoa)
  dedupe_key  text unique,
  created_at  timestamptz not null default now(),
  read_at     timestamptz,
  -- envio do push
  push_status text not null default 'pending' check (push_status in ('pending', 'sent', 'skipped', 'failed')),
  pushed_at   timestamptz,
  push_error  text
);
create index notifications_profile_idx on public.notifications (profile_id, created_at desc);
create index notifications_pending_idx on public.notifications (created_at) where push_status = 'pending';

alter table public.notifications enable row level security;
create policy "dono lê as próprias notificações" on public.notifications
  for select to authenticated using (profile_id = (select auth.uid()));
create policy "dono marca como lida" on public.notifications
  for update to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
-- inserções só pelos triggers (security definer) e pela Edge Function (service_role)

-- ---------------------------------------------------------------------------
-- Formatação de data em pt-BR ("sáb, 5/12 às 19:30") no fuso do ministério
-- ---------------------------------------------------------------------------
create or replace function public.format_when(p_at timestamptz, p_tz text)
returns text language sql immutable set search_path = ''
as $$
  select (array['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'])[extract(dow from p_at at time zone p_tz)::int + 1]
         || ', ' || to_char(p_at at time zone p_tz, 'FMDD/FMMM') || ' às ' || to_char(p_at at time zone p_tz, 'HH24:MI');
$$;

create or replace function public.role_label(p_role public.rehearsal_role_key)
returns text language sql immutable set search_path = ''
as $$
  select case p_role
    when 'vocal_principal' then 'Vocal Principal' when 'back_vocal' then 'Back Vocal'
    when 'guitarra' then 'Guitarra' when 'violao' then 'Violão' when 'baixo' then 'Baixo'
    when 'teclado' then 'Teclado' when 'bateria' then 'Bateria' end;
$$;

-- ---------------------------------------------------------------------------
-- Novo ensaio → toda a equipe (menos quem criou)
-- ---------------------------------------------------------------------------
create or replace function public.notify_new_rehearsal()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_tz text;
begin
  select timezone into v_tz from public.ministries where id = new.ministry_id;
  insert into public.notifications (profile_id, kind, title, body, url, dedupe_key)
  select mm.profile_id, 'new_rehearsal', 'Novo ensaio marcado',
         new.title || ' · ' || public.format_when(new.starts_at, v_tz) || ' · ' || new.location,
         '/ensaio/' || new.id, 'new_rehearsal:' || new.id || ':' || mm.profile_id
  from public.ministry_members mm
  left join public.notification_settings ns on ns.profile_id = mm.profile_id
  where mm.ministry_id = new.ministry_id
    and mm.profile_id is distinct from coalesce((select auth.uid()), new.created_by)
    and coalesce(ns.rehearsal_notifications, true)
  on conflict (dedupe_key) do nothing;
  return new;
end;
$$;

create trigger rehearsals_notify after insert on public.rehearsals
  for each row execute function public.notify_new_rehearsal();

-- ---------------------------------------------------------------------------
-- Pessoa escalada → avisa a pessoa (se não foi ela mesma)
-- ---------------------------------------------------------------------------
create or replace function public.notify_scheduled()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare r record;
begin
  if new.member_id is null or new.member_id is not distinct from (case when tg_op = 'UPDATE' then old.member_id end) then
    return new;
  end if;
  if new.member_id = (select auth.uid()) then
    return new;
  end if;
  if not coalesce((select rehearsal_notifications from public.notification_settings where profile_id = new.member_id), true) then
    return new;
  end if;
  select rh.title, rh.starts_at, m.timezone into r
  from public.rehearsals rh join public.ministries m on m.id = rh.ministry_id where rh.id = new.rehearsal_id;
  insert into public.notifications (profile_id, kind, title, body, url, dedupe_key)
  values (new.member_id, 'scheduled', 'Você foi escalado(a) 🎵',
          public.role_label(new.role) || ' · ' || r.title || ', ' || public.format_when(r.starts_at, r.timezone) || '. Confirme sua presença.',
          '/ensaio/' || new.rehearsal_id || '?aba=escala',
          'scheduled:' || new.id || ':' || new.member_id || ':' || extract(epoch from now())::bigint)
  on conflict (dedupe_key) do nothing;
  return new;
end;
$$;

create trigger rehearsal_roles_notify after insert or update of member_id on public.rehearsal_roles
  for each row execute function public.notify_scheduled();

-- ---------------------------------------------------------------------------
-- Nova mensagem no chat → equipe do ministério (menos o autor)
-- ---------------------------------------------------------------------------
create or replace function public.notify_chat_message()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_ministry uuid;
  v_service text;
  v_author text;
  v_preview text;
begin
  select rh.ministry_id, rh.service_type into v_ministry, v_service from public.rehearsals rh where rh.id = new.rehearsal_id;
  select display_name into v_author from public.profiles where id = new.author_id;
  v_preview := case new.type
    when 'audio' then '🎤 Mensagem de voz'
    when 'image' then '📷 ' || coalesce(nullif(new.content, ''), 'Foto')
    else left(replace(new.content, '**', ''), 140) end;
  insert into public.notifications (profile_id, kind, title, body, url, dedupe_key)
  select mm.profile_id, 'chat', 'Chat · ' || v_service, v_author || ': ' || v_preview,
         '/ensaio/' || new.rehearsal_id || '/chat', 'chat:' || new.id || ':' || mm.profile_id
  from public.ministry_members mm
  left join public.notification_settings ns on ns.profile_id = mm.profile_id
  where mm.ministry_id = v_ministry and mm.profile_id <> new.author_id
    and coalesce(ns.chat_notifications, true)
  on conflict (dedupe_key) do nothing;
  return new;
end;
$$;

create trigger messages_notify after insert on public.messages
  for each row execute function public.notify_chat_message();

-- ---------------------------------------------------------------------------
-- Lembretes: chamada pelo pg_cron (a cada minuto). Para cada pessoa escalada
-- (e não recusada), cria o lembrete quando faltar o prazo que ela escolheu.
-- ---------------------------------------------------------------------------
create or replace function public.enqueue_reminders()
returns integer language plpgsql security definer set search_path = ''
as $$
declare v_count integer;
begin
  insert into public.notifications (profile_id, kind, title, body, url, dedupe_key)
  select rr.member_id, 'reminder', 'Lembrete: ' || rh.title,
         case when rh.starts_at - now() < interval '1 hour' then 'Começa em ' || greatest(1, ceil(extract(epoch from rh.starts_at - now()) / 60))::int || ' min'
              else public.format_when(rh.starts_at, m.timezone) end
         || ' · ' || rh.location || ' · ' || public.role_label(rr.role)
         || case when rr.status = 'pending' then '. Você ainda não confirmou presença.' else '.' end,
         '/ensaio/' || rh.id, 'reminder:' || rh.id || ':' || rr.member_id
  from public.rehearsal_roles rr
  join public.rehearsals rh on rh.id = rr.rehearsal_id
  join public.ministries m on m.id = rh.ministry_id
  left join public.notification_settings ns on ns.profile_id = rr.member_id
  where rr.member_id is not null
    and rr.status <> 'declined'
    and rh.starts_at > now()
    and rh.starts_at <= now() + make_interval(mins => coalesce(ns.reminder_minutes, 1440))
    and coalesce(ns.rehearsal_notifications, true)
  on conflict (dedupe_key) do nothing;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.enqueue_reminders() from public, anon, authenticated;
revoke execute on function public.notify_new_rehearsal(), public.notify_scheduled(), public.notify_chat_message() from public, anon, authenticated;

-- Itens pendentes para o envio (usado pela Edge Function com service_role)
create or replace function public.pending_pushes(p_limit integer default 500)
returns table (notification_id uuid, token text, title text, body text, url text, kind text, badge integer)
language sql stable security definer set search_path = ''
as $$
  select n.id, t.token, n.title, n.body, n.url, n.kind,
         (select count(*)::int from public.notifications x where x.profile_id = n.profile_id and x.read_at is null)
  from public.notifications n
  join public.push_tokens t on t.profile_id = n.profile_id
  where n.push_status = 'pending' and n.created_at > now() - interval '1 day'
  order by n.created_at
  limit p_limit;
$$;
revoke execute on function public.pending_pushes(integer) from public, anon, authenticated;

-- Quem não tem aparelho registrado: marca como "skipped" (fica só no histórico do app)
create or replace function public.skip_pushes_without_token()
returns integer language sql security definer set search_path = ''
as $$
  with u as (
    update public.notifications n set push_status = 'skipped', pushed_at = now()
    where n.push_status = 'pending'
      and (n.created_at <= now() - interval '1 day'
           or not exists (select 1 from public.push_tokens t where t.profile_id = n.profile_id))
    returning 1
  ) select count(*)::int from u;
$$;
revoke execute on function public.skip_pushes_without_token() from public, anon, authenticated;

-- Realtime: o sino da Home atualiza sozinho
alter publication supabase_realtime add table public.notifications;
