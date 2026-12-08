-- =============================================================================
-- Louvor Hub — integrantes cadastrados pelo nome (ainda sem conta)
--   O líder cadastra a equipe pelo nome, com função e papel. Depois coloca o
--   e-mail e/ou WhatsApp e manda um convite individual. Quem entra pelo link
--   individual (ou cria a conta com o e-mail cadastrado) já cai na equipe com
--   o papel e as funções que o líder definiu, sem precisar de aprovação.
-- =============================================================================

create or replace function public.generate_member_token()
returns text language plpgsql volatile set search_path = ''
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
begin
  loop
    v_code := '';
    for i in 1..10 loop
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.ministries where upper(invite_code) = v_code);
  end loop;
  return v_code;
end;
$$;

create table public.pending_members (
  id          uuid primary key default gen_random_uuid(),
  ministry_id uuid not null references public.ministries (id) on delete cascade,
  name        text not null check (length(trim(name)) between 1 and 80),
  title       text check (title is null or length(title) <= 60),
  role        public.member_role not null default 'member',
  instruments text[] not null default '{}',
  email       text check (email is null or (length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  phone       text check (phone is null or phone ~ '^[0-9]{10,15}$'),
  token       text not null unique,  -- definido pelo gatilho
  invited_at  timestamptz,
  created_by  uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index pending_members_ministry_idx on public.pending_members (ministry_id, created_at);
create index pending_members_email_idx on public.pending_members (lower(email)) where email is not null;

alter table public.pending_members enable row level security;
create policy "líderes veem os cadastrados" on public.pending_members
  for select to authenticated using (public.is_leader(ministry_id));
create policy "líderes cadastram" on public.pending_members
  for insert to authenticated with check (public.is_leader(ministry_id));
create policy "líderes editam" on public.pending_members
  for update to authenticated using (public.is_leader(ministry_id)) with check (public.is_leader(ministry_id));
create policy "líderes removem" on public.pending_members
  for delete to authenticated using (public.is_leader(ministry_id));

-- Normaliza dados e impede que um líder (não admin) cadastre administradores
create or replace function public.pending_members_guard()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  new.name := trim(new.name);
  new.title := nullif(trim(new.title), '');
  new.email := nullif(lower(trim(new.email)), '');
  new.phone := nullif(regexp_replace(coalesce(new.phone, ''), '[^0-9]', '', 'g'), '');
  -- número brasileiro sem DDI: acrescenta 55
  if new.phone is not null and length(new.phone) in (10, 11) then
    new.phone := '55' || new.phone;
  end if;
  if new.role = 'admin' and (tg_op = 'INSERT' or old.role is distinct from 'admin')
     and (select auth.uid()) is not null and not public.is_admin(new.ministry_id) then
    raise exception 'Só administradores podem cadastrar outro administrador.' using errcode = '42501';
  end if;
  if tg_op = 'INSERT' then
    new.token := public.generate_member_token();
    new.invited_at := null;
  end if;
  if tg_op = 'UPDATE' then
    new.ministry_id := old.ministry_id;
    new.token := old.token;
  end if;
  return new;
end;
$$;
create trigger pending_members_guard before insert or update on public.pending_members
  for each row execute function public.pending_members_guard();

-- Transforma um cadastro em integrante de verdade (uso interno)
create or replace function public.claim_pending_member(p_pending public.pending_members, p_uid uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.ministry_members (ministry_id, profile_id, role, instruments)
  values (p_pending.ministry_id, p_uid, p_pending.role, p_pending.instruments)
  on conflict (ministry_id, profile_id) do update
    set role = case
          when public.ministry_members.role = 'admin' or excluded.role = 'admin' then 'admin'::public.member_role
          when public.ministry_members.role = 'leader' or excluded.role = 'leader' then 'leader'::public.member_role
          else 'member'::public.member_role end,
        instruments = (select array(select distinct unnest(public.ministry_members.instruments || excluded.instruments)));
  update public.profiles set title = p_pending.title
    where id = p_uid and title is null and p_pending.title is not null;
  delete from public.join_requests where ministry_id = p_pending.ministry_id and profile_id = p_uid;
  delete from public.pending_members where id = p_pending.id;
end;
$$;

-- Cadastros com o e-mail confirmado de quem está logado
create or replace function public.my_pending_by_email(p_uid uuid)
returns setof public.pending_members
language sql stable security definer set search_path = ''
as $$
  select pm.* from public.pending_members pm
  join auth.users u on u.id = p_uid
  where u.email_confirmed_at is not null and pm.email is not null and pm.email = lower(u.email);
$$;

-- Entrar: aceita o código do ministério OU o código individual do integrante
drop function public.join_ministry(text);
create function public.join_ministry(p_code text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_row public.ministries;
  v_pending public.pending_members;
  v_name text;
  v_status text;
begin
  if v_uid is null then
    raise exception 'Faça login para entrar em um ministério.' using errcode = '42501';
  end if;

  -- Convite individual
  select * into v_pending from public.pending_members where token = upper(trim(p_code));
  if found then
    select * into v_row from public.ministries where id = v_pending.ministry_id;
    perform public.claim_pending_member(v_pending, v_uid);
    return jsonb_build_object('status', 'joined', 'ministry_id', v_row.id, 'church', v_row.church, 'name', v_row.name);
  end if;

  select * into v_row from public.ministries where upper(invite_code) = upper(trim(p_code));
  if not found then
    raise exception 'Código de convite inválido ou expirado.' using errcode = 'P0002';
  end if;

  -- O líder cadastrou o e-mail desta pessoa: entra direto com o papel definido
  select * into v_pending from public.my_pending_by_email(v_uid) p where p.ministry_id = v_row.id limit 1;
  if found then
    perform public.claim_pending_member(v_pending, v_uid);
    return jsonb_build_object('status', 'joined', 'ministry_id', v_row.id, 'church', v_row.church, 'name', v_row.name);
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

-- Ao entrar no app: se algum líder cadastrou o meu e-mail, já entro na equipe
create or replace function public.claim_invites_by_email()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_pending public.pending_members;
  v_count integer := 0;
begin
  if v_uid is null then return 0; end if;
  for v_pending in select * from public.my_pending_by_email(v_uid) loop
    perform public.claim_pending_member(v_pending, v_uid);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- Dados para a tela de convite individual (sem login): nome da pessoa e da igreja
create or replace function public.peek_invite(p_code text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select jsonb_build_object('kind', 'personal', 'name', pm.name, 'church', m.church, 'ministry', m.name)
       from public.pending_members pm join public.ministries m on m.id = pm.ministry_id
      where pm.token = upper(trim(p_code))),
    (select jsonb_build_object('kind', 'ministry', 'church', m.church, 'ministry', m.name)
       from public.ministries m where upper(m.invite_code) = upper(trim(p_code)))
  );
$$;

revoke execute on function public.generate_member_token(), public.pending_members_guard(),
  public.claim_pending_member(public.pending_members, uuid), public.my_pending_by_email(uuid) from public, anon, authenticated;
revoke execute on function public.join_ministry(text), public.claim_invites_by_email(), public.peek_invite(text) from public, anon;
grant execute on function public.join_ministry(text), public.claim_invites_by_email() to authenticated;
grant execute on function public.peek_invite(text) to anon, authenticated;
