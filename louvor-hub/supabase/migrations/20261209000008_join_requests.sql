-- =============================================================================
-- Louvor Hub — convite com aprovação opcional
--   O administrador escolhe se quem usa o convite entra direto ou fica
--   aguardando aprovação. Pedidos ficam em join_requests (a pessoa ainda NÃO
--   é membro, então não vê nada do ministério até ser aceita).
-- =============================================================================

alter table public.ministries add column join_requires_approval boolean not null default false;

create table public.join_requests (
  ministry_id uuid not null references public.ministries (id) on delete cascade,
  profile_id  uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (ministry_id, profile_id)
);
create index join_requests_profile_idx on public.join_requests (profile_id);

alter table public.join_requests enable row level security;
create policy "quem pediu vê o próprio pedido" on public.join_requests
  for select to authenticated using (profile_id = (select auth.uid()));
create policy "líderes veem os pedidos" on public.join_requests
  for select to authenticated using (public.is_leader(ministry_id));
create policy "quem pediu pode cancelar" on public.join_requests
  for delete to authenticated using (profile_id = (select auth.uid()));
-- criar / aceitar / recusar só pelas RPCs abaixo

-- novos tipos de aviso
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('new_rehearsal', 'scheduled', 'reminder', 'chat', 'join_request', 'join_approved'));

-- Códigos novos mais difíceis de adivinhar (5 caracteres sem letras ambíguas)
create or replace function public.generate_invite_code(p_short text)
returns text language plpgsql set search_path = ''
as $$
declare
  v_prefix text := upper(left(regexp_replace(
    translate(p_short, 'áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ', 'aaaaaeeeeiiiiooooouuuucAAAAAEEEEIIIIOOOOOUUUUC'),
    '[^A-Za-z0-9]', '', 'g'), 8));
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_suffix text;
  v_code text;
begin
  if v_prefix = '' then v_prefix := 'LOUVOR'; end if;
  loop
    select string_agg(substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1), '')
      into v_suffix from generate_series(1, 5);
    v_code := v_prefix || '-' || v_suffix;
    exit when not exists (select 1 from public.ministries where invite_code = v_code);
  end loop;
  return v_code;
end;
$$;
revoke execute on function public.generate_invite_code(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Entrar pelo convite: entra direto OU cria um pedido de aprovação
--   Retorna { status: 'joined' | 'pending', ministry_id, church, name }
-- ---------------------------------------------------------------------------
drop function public.join_ministry(text);
create function public.join_ministry(p_code text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_row public.ministries;
  v_name text;
  v_status text;
begin
  if v_uid is null then
    raise exception 'Faça login para entrar em um ministério.' using errcode = '42501';
  end if;
  select * into v_row from public.ministries where upper(invite_code) = upper(trim(p_code));
  if not found then
    raise exception 'Código de convite inválido ou expirado.' using errcode = 'P0002';
  end if;

  if exists (select 1 from public.ministry_members where ministry_id = v_row.id and profile_id = v_uid) then
    v_status := 'joined';
  elsif not v_row.join_requires_approval then
    insert into public.ministry_members (ministry_id, profile_id, role) values (v_row.id, v_uid, 'member')
    on conflict do nothing;
    delete from public.join_requests where ministry_id = v_row.id and profile_id = v_uid;
    v_status := 'joined';
  else
    v_status := 'pending';
    insert into public.join_requests (ministry_id, profile_id) values (v_row.id, v_uid)
    on conflict do nothing;
    if found then
      select coalesce(nullif(trim(display_name), ''), full_name) into v_name from public.profiles where id = v_uid;
      -- avisa administradores e líderes
      insert into public.notifications (profile_id, kind, title, body, url, dedupe_key)
      select mm.profile_id, 'join_request', 'Pedido para entrar na equipe',
             coalesce(v_name, 'Alguém') || ' quer entrar no ' || v_row.short_name || '. Toque para aceitar ou recusar.',
             '/configuracoes/convidar',
             'join:' || v_row.id || ':' || v_uid || ':' || mm.profile_id || ':' || extract(epoch from now())::bigint
      from public.ministry_members mm
      where mm.ministry_id = v_row.id and mm.role in ('admin', 'leader')
      on conflict (dedupe_key) do nothing;
    end if;
  end if;

  return jsonb_build_object('status', v_status, 'ministry_id', v_row.id, 'church', v_row.church, 'name', v_row.name);
end;
$$;

-- Pedidos pendentes de um ministério (para administradores e líderes)
create or replace function public.list_join_requests(p_ministry uuid)
returns table (profile_id uuid, full_name text, avatar_url text, created_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_leader(p_ministry) then
    raise exception 'Apenas líderes podem ver os pedidos.' using errcode = '42501';
  end if;
  return query
    select r.profile_id, coalesce(nullif(trim(p.display_name), ''), p.full_name), p.avatar_url, r.created_at
    from public.join_requests r join public.profiles p on p.id = r.profile_id
    where r.ministry_id = p_ministry
    order by r.created_at;
end;
$$;

-- Aceitar ou recusar um pedido
create or replace function public.respond_join_request(p_ministry uuid, p_profile uuid, p_accept boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare v_row public.ministries;
begin
  if not public.is_leader(p_ministry) then
    raise exception 'Apenas líderes podem aceitar pedidos.' using errcode = '42501';
  end if;
  delete from public.join_requests where ministry_id = p_ministry and profile_id = p_profile;
  if not found then
    raise exception 'Este pedido não existe mais.' using errcode = 'P0002';
  end if;
  if p_accept then
    insert into public.ministry_members (ministry_id, profile_id, role) values (p_ministry, p_profile, 'member')
    on conflict do nothing;
    select * into v_row from public.ministries where id = p_ministry;
    insert into public.notifications (profile_id, kind, title, body, url, dedupe_key)
    values (p_profile, 'join_approved', 'Você entrou na equipe! 🎉',
            'Seu pedido para o ' || v_row.name || ' (' || v_row.church || ') foi aceito.', '/',
            'joined:' || p_ministry || ':' || p_profile)
    on conflict (dedupe_key) do nothing;
  end if;
end;
$$;

-- Meus pedidos aguardando aprovação (a pessoa ainda não vê o ministério pelas policies)
create or replace function public.my_join_requests()
returns table (ministry_id uuid, church text, name text, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select r.ministry_id, m.church, m.name, r.created_at
  from public.join_requests r join public.ministries m on m.id = r.ministry_id
  where r.profile_id = (select auth.uid())
  order by r.created_at;
$$;

revoke execute on function public.join_ministry(text), public.list_join_requests(uuid),
  public.respond_join_request(uuid, uuid, boolean), public.my_join_requests() from public, anon;
grant execute on function public.join_ministry(text), public.list_join_requests(uuid),
  public.respond_join_request(uuid, uuid, boolean), public.my_join_requests() to authenticated;
