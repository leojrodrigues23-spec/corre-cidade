-- =============================================================================
-- Louvor Hub — funções auxiliares, triggers e RPCs
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helpers de permissão (security definer para não recursar nas policies)
-- ---------------------------------------------------------------------------
create or replace function public.is_member(p_ministry uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.ministry_members
    where ministry_id = p_ministry and profile_id = (select auth.uid())
  );
$$;

create or replace function public.is_leader(p_ministry uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.ministry_members
    where ministry_id = p_ministry and profile_id = (select auth.uid())
      and role in ('leader', 'admin')
  );
$$;

create or replace function public.is_admin(p_ministry uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.ministry_members
    where ministry_id = p_ministry and profile_id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.rehearsal_ministry(p_rehearsal uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select ministry_id from public.rehearsals where id = p_rehearsal;
$$;

-- Dois usuários compartilham algum ministério? (para ver o perfil um do outro)
create or replace function public.shares_ministry(p_profile uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.ministry_members a
    join public.ministry_members b on b.ministry_id = a.ministry_id
    where a.profile_id = (select auth.uid()) and b.profile_id = p_profile
  );
$$;

-- Caminho do Storage "chat-media": "<rehearsal_id>/<arquivo>"
create or replace function public.can_access_rehearsal(p_rehearsal uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_member(public.rehearsal_ministry(p_rehearsal));
$$;

-- ---------------------------------------------------------------------------
-- Novo usuário → perfil + preferências
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_name text := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1));
  v_colors text[] := array['purple', 'blue', 'pink', 'green', 'orange', 'amber', 'cyan'];
begin
  insert into public.profiles (id, full_name, display_name, color)
  values (
    new.id,
    left(v_name, 80),
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), v_name), 40),
    v_colors[1 + floor(random() * array_length(v_colors, 1))::int]
  )
  on conflict (id) do nothing;
  insert into public.notification_settings (profile_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- updated_at automático
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); return new; end; $$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger songs_touch before update on public.songs
  for each row execute function public.touch_updated_at();
create trigger notification_settings_touch before update on public.notification_settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Novo ensaio → escala com as 7 funções vagas
-- ---------------------------------------------------------------------------
create or replace function public.create_default_roles()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.rehearsal_roles (rehearsal_id, role)
  select new.id, r from unnest(enum_range(null::public.rehearsal_role_key)) as r
  on conflict do nothing;
  return new;
end;
$$;

create trigger rehearsals_default_roles after insert on public.rehearsals
  for each row execute function public.create_default_roles();

-- ---------------------------------------------------------------------------
-- Escala: membro só pode mudar o PRÓPRIO status; líder pode tudo
-- ---------------------------------------------------------------------------
create or replace function public.guard_rehearsal_role_update()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return new; -- service_role / SQL editor
  end if;
  if public.is_leader(public.rehearsal_ministry(old.rehearsal_id)) then
    if new.member_id is distinct from old.member_id then
      new.status := 'pending';
      new.responded_at := null;
    end if;
  else
    if old.member_id is distinct from (select auth.uid())
       or new.member_id is distinct from old.member_id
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

create trigger rehearsal_roles_guard before update on public.rehearsal_roles
  for each row execute function public.guard_rehearsal_role_update();

-- ---------------------------------------------------------------------------
-- Membros: só líder muda papel; só admin mexe com admin; ninguém muda o próprio papel
-- ---------------------------------------------------------------------------
create or replace function public.guard_member_update()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;
  if new.ministry_id is distinct from old.ministry_id or new.profile_id is distinct from old.profile_id then
    raise exception 'Operação não permitida.' using errcode = '42501';
  end if;
  if new.role is distinct from old.role then
    if old.profile_id = (select auth.uid()) then
      raise exception 'Você não pode alterar o seu próprio papel.' using errcode = '42501';
    end if;
    if not public.is_leader(old.ministry_id) then
      raise exception 'Apenas líderes alteram papéis.' using errcode = '42501';
    end if;
    if (old.role = 'admin' or new.role = 'admin') and not public.is_admin(old.ministry_id) then
      raise exception 'Apenas administradores alteram administradores.' using errcode = '42501';
    end if;
  end if;
  if new.instruments is distinct from old.instruments
     and old.profile_id <> (select auth.uid()) and not public.is_leader(old.ministry_id) then
    raise exception 'Você só pode alterar os seus instrumentos.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger ministry_members_guard before update on public.ministry_members
  for each row execute function public.guard_member_update();

-- ---------------------------------------------------------------------------
-- Mensagem lida: preenche rehearsal_id
-- ---------------------------------------------------------------------------
create or replace function public.fill_message_read()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  select rehearsal_id into new.rehearsal_id from public.messages where id = new.message_id;
  return new;
end;
$$;

create trigger message_reads_fill before insert on public.message_reads
  for each row execute function public.fill_message_read();

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------
create or replace function public.generate_invite_code(p_short text)
returns text language plpgsql set search_path = ''
as $$
declare
  v_prefix text := upper(left(regexp_replace(
    translate(p_short, 'áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ', 'aaaaaeeeeiiiiooooouuuucAAAAAEEEEIIIIOOOOOUUUUC'),
    '[^A-Za-z0-9]', '', 'g'), 8));
  v_code text;
begin
  if v_prefix = '' then v_prefix := 'LOUVOR'; end if;
  loop
    v_code := v_prefix || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 3));
    exit when not exists (select 1 from public.ministries where invite_code = v_code);
  end loop;
  return v_code;
end;
$$;

-- Cria um ministério e torna quem criou administrador
create or replace function public.create_ministry(p_church text, p_short_name text, p_name text default 'Ministério de Louvor')
returns public.ministries
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_row public.ministries;
begin
  if v_uid is null then
    raise exception 'Faça login para criar um ministério.' using errcode = '42501';
  end if;
  insert into public.ministries (name, church, short_name, invite_code, created_by)
  values (coalesce(nullif(trim(p_name), ''), 'Ministério de Louvor'), trim(p_church), trim(p_short_name),
          public.generate_invite_code(p_short_name), v_uid)
  returning * into v_row;
  insert into public.ministry_members (ministry_id, profile_id, role) values (v_row.id, v_uid, 'admin');
  return v_row;
end;
$$;

-- Entra num ministério pelo código de convite (como membro)
create or replace function public.join_ministry(p_code text)
returns public.ministries
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_row public.ministries;
begin
  if v_uid is null then
    raise exception 'Faça login para entrar em um ministério.' using errcode = '42501';
  end if;
  select * into v_row from public.ministries where upper(invite_code) = upper(trim(p_code));
  if not found then
    raise exception 'Código de convite inválido ou expirado.' using errcode = 'P0002';
  end if;
  insert into public.ministry_members (ministry_id, profile_id, role)
  values (v_row.id, v_uid, 'member')
  on conflict do nothing;
  return v_row;
end;
$$;

-- Gera um novo código (o antigo deixa de funcionar)
create or replace function public.rotate_invite_code(p_ministry uuid)
returns text
language plpgsql security definer set search_path = ''
as $$
declare v_code text;
begin
  if not public.is_leader(p_ministry) then
    raise exception 'Apenas líderes podem gerar um novo convite.' using errcode = '42501';
  end if;
  update public.ministries set invite_code = public.generate_invite_code(short_name)
  where id = p_ministry returning invite_code into v_code;
  return v_code;
end;
$$;

-- Reordena o setlist numa única transação
create or replace function public.reorder_setlist(p_rehearsal uuid, p_ids uuid[])
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  if not public.is_leader(public.rehearsal_ministry(p_rehearsal)) then
    raise exception 'Apenas líderes reordenam o setlist.' using errcode = '42501';
  end if;
  update public.rehearsal_songs rs
  set position = o.ord
  from unnest(p_ids) with ordinality as o(id, ord)
  where rs.id = o.id and rs.rehearsal_id = p_rehearsal;
end;
$$;

-- Adiciona ao fim do setlist
create or replace function public.add_to_setlist(p_rehearsal uuid, p_song uuid, p_key text, p_tag text default null)
returns public.rehearsal_songs
language plpgsql security invoker set search_path = ''
as $$
declare v_row public.rehearsal_songs;
begin
  insert into public.rehearsal_songs (rehearsal_id, song_id, key, tag, position)
  values (p_rehearsal, p_song, p_key, p_tag,
          coalesce((select max(position) from public.rehearsal_songs where rehearsal_id = p_rehearsal), 0) + 1)
  returning * into v_row;
  return v_row;
exception when unique_violation then
  raise exception 'Essa música já está no setlist.' using errcode = '23505';
end;
$$;

-- Quantidade de mensagens não lidas por mim no ministério
create or replace function public.unread_count(p_ministry uuid)
returns integer
language sql stable security invoker set search_path = ''
as $$
  select count(*)::int
  from public.messages m
  join public.rehearsals r on r.id = m.rehearsal_id
  where r.ministry_id = p_ministry
    and m.author_id <> (select auth.uid())
    and not exists (
      select 1 from public.message_reads mr
      where mr.message_id = m.id and mr.profile_id = (select auth.uid())
    );
$$;

-- Marca várias mensagens como lidas
create or replace function public.mark_messages_read(p_ids uuid[])
returns void
language sql security invoker set search_path = ''
as $$
  insert into public.message_reads (message_id, profile_id, rehearsal_id)
  select m.id, (select auth.uid()), m.rehearsal_id
  from public.messages m
  where m.id = any (p_ids) and m.author_id <> (select auth.uid())
  on conflict do nothing;
$$;

revoke execute on function public.generate_invite_code(text) from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
