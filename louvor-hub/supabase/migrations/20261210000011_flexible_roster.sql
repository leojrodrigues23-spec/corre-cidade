-- =============================================================================
-- Louvor Hub — escala flexível
--   • Mais de uma vaga para a mesma função (ex.: 3 back vocals)
--   • Escalar quem foi cadastrado pelo nome e ainda não entrou no app.
--     A escala guarda só o NOME (guest_name), para que os membros vejam quem
--     vai cantar sem ter acesso a e-mail, telefone ou código de convite.
--     Quando a pessoa entra no app, as vagas passam a ser dela.
-- =============================================================================

alter table public.rehearsal_roles drop constraint if exists rehearsal_roles_rehearsal_id_role_key;
alter table public.rehearsal_roles
  add column pending_member_id uuid references public.pending_members (id) on delete set null,
  add column guest_name text check (guest_name is null or length(guest_name) <= 80),
  add column created_at timestamptz not null default now(),
  add constraint rehearsal_roles_one_person check (member_id is null or pending_member_id is null);
create index rehearsal_roles_pending_idx on public.rehearsal_roles (pending_member_id) where pending_member_id is not null;
create index rehearsal_roles_rehearsal_idx on public.rehearsal_roles (rehearsal_id, role, created_at);

-- Nome de quem ainda não entrou vem do cadastro (o cliente não escolhe)
create or replace function public.rehearsal_roles_guest_name()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.pending_member_id is not null then
    select pm.name into new.guest_name from public.pending_members pm
      join public.rehearsals r on r.id = new.rehearsal_id
     where pm.id = new.pending_member_id and pm.ministry_id = r.ministry_id;
    if new.guest_name is null then
      raise exception 'Integrante não encontrado neste ministério.' using errcode = 'P0002';
    end if;
    new.member_id := null;
  else
    new.guest_name := null;
  end if;
  if tg_op = 'UPDATE' and new.pending_member_id is distinct from old.pending_member_id then
    new.status := 'pending';
    new.responded_at := null;
  end if;
  return new;
end;
$$;
create trigger rehearsal_roles_guest_name before insert or update on public.rehearsal_roles
  for each row execute function public.rehearsal_roles_guest_name();

-- Se o nome do cadastro mudar, a escala acompanha
create or replace function public.pending_members_sync_name()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.name is distinct from old.name then
    update public.rehearsal_roles set guest_name = new.name where pending_member_id = new.id;
  end if;
  return new;
end;
$$;
create trigger pending_members_sync_name after update of name on public.pending_members
  for each row execute function public.pending_members_sync_name();

-- Removido da lista: as vagas dele ficam vagas (e sem o nome)
create or replace function public.pending_members_clear_roles()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  update public.rehearsal_roles set pending_member_id = null, guest_name = null, status = 'pending', responded_at = null
   where pending_member_id = old.id;
  return old;
end;
$$;
create trigger pending_members_clear_roles before delete on public.pending_members
  for each row execute function public.pending_members_clear_roles();

-- O guarda da escala deixa a vaga ir para quem acabou de entrar pelo convite
create or replace function public.guard_rehearsal_role_update()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null or current_setting('louvorhub.claiming', true) = 'on' then
    return new; -- service_role / SQL editor / convite sendo usado
  end if;
  if public.is_leader(public.rehearsal_ministry(old.rehearsal_id)) then
    if new.member_id is distinct from old.member_id then
      new.status := 'pending';
      new.responded_at := null;
    end if;
  else
    if old.member_id is distinct from (select auth.uid())
       or new.member_id is distinct from old.member_id
       or new.pending_member_id is distinct from old.pending_member_id
       or new.role is distinct from old.role
       or new.rehearsal_id is distinct from old.rehearsal_id then
      raise exception 'Você só pode confirmar ou recusar a sua própria presença.'
        using errcode = '42501';
    end if;
  end if;
  if new.status is distinct from old.status then
    new.responded_at := case when new.status = 'pending' then null else now() end;
  end if;
  return new;
end;
$$;

-- Ao usar o convite, a pessoa assume as vagas em que já estava escalada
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

  perform set_config('louvorhub.claiming', 'on', true);
  update public.rehearsal_roles
     set member_id = p_uid, pending_member_id = null, guest_name = null
   where pending_member_id = p_pending.id;
  perform set_config('louvorhub.claiming', 'off', true);

  delete from public.join_requests where ministry_id = p_pending.ministry_id and profile_id = p_uid;
  delete from public.pending_members where id = p_pending.id;
end;
$$;

-- Ensaio novo: uma vaga por função (a vaga de back vocal pode ser repetida depois)
create or replace function public.create_default_roles()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.rehearsal_roles (rehearsal_id, role)
  select new.id, r from unnest(enum_range(null::public.rehearsal_role_key)) as r;
  return new;
end;
$$;

revoke execute on function public.rehearsal_roles_guest_name(), public.pending_members_sync_name(),
  public.pending_members_clear_roles(), public.claim_pending_member(public.pending_members, uuid) from public, anon, authenticated;
