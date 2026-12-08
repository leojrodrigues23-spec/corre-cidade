-- =============================================================================
-- Louvor Hub — sugestões de funções e novidades do app
--   Qualquer pessoa sugere uma função; só o "administrador do app" (dono do
--   Louvor Hub, não o admin de um ministério) vê todas e marca como adotada.
--   Ao adotar, a ideia vira uma Novidade visível para todos e o autor é avisado.
-- =============================================================================

-- Administradores do app (cadastrados manualmente)
create table public.app_admins (
  profile_id uuid primary key references public.profiles (id) on delete cascade
);
alter table public.app_admins enable row level security;
create policy "ver se eu sou admin do app" on public.app_admins
  for select to authenticated using (profile_id = (select auth.uid()));

create or replace function public.is_app_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.app_admins where profile_id = (select auth.uid()));
$$;

-- Sugestões -------------------------------------------------------------------
create table public.feature_suggestions (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid default auth.uid() references public.profiles (id) on delete set null,
  title       text not null check (length(trim(title)) between 3 and 120),
  details     text check (details is null or length(details) <= 2000),
  status      text not null default 'new' check (status in ('new', 'planned', 'done', 'declined')),
  admin_note  text check (admin_note is null or length(admin_note) <= 500),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index feature_suggestions_profile_idx on public.feature_suggestions (profile_id, created_at desc);
create index feature_suggestions_status_idx on public.feature_suggestions (status, created_at desc);

alter table public.feature_suggestions enable row level security;
create policy "enviar sugestão" on public.feature_suggestions
  for insert to authenticated
  with check (profile_id = (select auth.uid()) and status = 'new' and admin_note is null);
create policy "ver as minhas (admin do app vê todas)" on public.feature_suggestions
  for select to authenticated using (profile_id = (select auth.uid()) or public.is_app_admin());
create policy "admin do app responde" on public.feature_suggestions
  for update to authenticated using (public.is_app_admin()) with check (public.is_app_admin());
create policy "apagar a minha enquanto nova (ou admin do app)" on public.feature_suggestions
  for delete to authenticated using ((profile_id = (select auth.uid()) and status = 'new') or public.is_app_admin());

-- Evita abuso: no máximo 10 sugestões por pessoa a cada 24 h
create or replace function public.limit_suggestions()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if (select count(*) from public.feature_suggestions
      where profile_id = new.profile_id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Você já enviou muitas sugestões hoje. Tente amanhã.' using errcode = '54000';
  end if;
  new.title := trim(new.title);
  new.details := nullif(trim(new.details), '');
  return new;
end;
$$;
create trigger feature_suggestions_limit before insert on public.feature_suggestions
  for each row execute function public.limit_suggestions();

-- Novidades -------------------------------------------------------------------
create table public.app_updates (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (length(trim(title)) between 3 and 120),
  body          text not null check (length(body) <= 2000),
  suggestion_id uuid references public.feature_suggestions (id) on delete set null,
  created_at    timestamptz not null default now()
);
create index app_updates_created_idx on public.app_updates (created_at desc);
alter table public.app_updates enable row level security;
create policy "todos veem as novidades" on public.app_updates
  for select to authenticated using (true);
create policy "admin do app publica novidades" on public.app_updates
  for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

-- Avisos para quem sugeriu ----------------------------------------------------
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('new_rehearsal', 'scheduled', 'reminder', 'chat', 'join_request', 'join_approved', 'suggestion'));

create or replace function public.notify_suggestion_status()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  new.updated_at := now();
  if new.status is distinct from old.status and new.profile_id is not null and new.status <> 'new' then
    insert into public.notifications (profile_id, kind, title, body, url, dedupe_key)
    values (
      new.profile_id, 'suggestion',
      case new.status
        when 'done' then 'Sua ideia virou função! 🎉'
        when 'planned' then 'Sua ideia está nos planos 💡'
        else 'Sobre a sua sugestão' end,
      '"' || new.title || '"' || case new.status
        when 'done' then ' já está no app. Obrigado por sugerir!'
        when 'planned' then ' foi aprovada e vai entrar numa próxima versão.'
        else coalesce(': ' || new.admin_note, ' não vai entrar por enquanto. Obrigado por sugerir!') end,
      case new.status when 'done' then '/configuracoes/novidades' else '/configuracoes/sugestoes' end,
      'suggestion:' || new.id || ':' || new.status
    )
    on conflict (dedupe_key) do nothing;
  end if;
  return new;
end;
$$;
create trigger feature_suggestions_status before update on public.feature_suggestions
  for each row execute function public.notify_suggestion_status();

-- Admin do app: todas as sugestões com o nome de quem enviou
create or replace function public.admin_list_suggestions()
returns table (id uuid, title text, details text, status text, admin_note text, created_at timestamptz, author_name text, church text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_app_admin() then
    raise exception 'Apenas o administrador do app.' using errcode = '42501';
  end if;
  return query
    select s.id, s.title, s.details, s.status, s.admin_note, s.created_at,
           coalesce(nullif(trim(p.display_name), ''), p.full_name),
           (select m.church from public.ministry_members mm join public.ministries m on m.id = mm.ministry_id
            where mm.profile_id = s.profile_id order by mm.joined_at limit 1)
    from public.feature_suggestions s left join public.profiles p on p.id = s.profile_id
    order by (s.status = 'new') desc, s.created_at desc;
end;
$$;

-- Admin do app: adota a sugestão e publica a novidade de uma vez
create or replace function public.adopt_suggestion(p_id uuid, p_title text, p_body text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_app_admin() then
    raise exception 'Apenas o administrador do app.' using errcode = '42501';
  end if;
  update public.feature_suggestions set status = 'done' where id = p_id;
  if not found then
    raise exception 'Sugestão não encontrada.' using errcode = 'P0002';
  end if;
  insert into public.app_updates (title, body, suggestion_id) values (trim(p_title), trim(p_body), p_id);
end;
$$;

revoke execute on function public.limit_suggestions(), public.notify_suggestion_status() from public, anon, authenticated;
revoke execute on function public.is_app_admin(), public.admin_list_suggestions(), public.adopt_suggestion(uuid, text, text) from public, anon;
grant execute on function public.is_app_admin(), public.admin_list_suggestions(), public.adopt_suggestion(uuid, text, text) to authenticated;

-- Primeiras novidades (o que já entrou recentemente)
insert into public.app_updates (title, body, created_at) values
  ('Convite por link', 'O líder manda um link pelo WhatsApp e a pessoa já entra na equipe ao criar a conta. Dá para exigir aprovação antes de entrar.', now() - interval '3 minutes'),
  ('Aviso de nova versão', 'Quando o app for atualizado aparece "Nova versão disponível". É só tocar em Atualizar.', now() - interval '2 minutes'),
  ('Apresentação e tutorial', 'Quem entra pela primeira vez vê como o app funciona. O passo a passo completo fica em Perfil → Como usar o app.', now() - interval '1 minute'),
  ('Sugestões de funções', 'Tem uma ideia para o app? Envie em Perfil → Sugerir uma função. Quando ela for adicionada, aparece aqui.', now());
