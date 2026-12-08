-- =============================================================================
-- Louvor Hub — excluir a própria conta (exigido pela Google Play e App Store)
--   Apaga o usuário de auth.users; perfil, participações, mensagens, leituras,
--   preferências e tokens somem em cascata. Ministério não fica sem admin:
--   se a pessoa era a única administradora, o membro mais antigo (de preferência
--   um líder) é promovido. A foto de perfil é removida pelo app via API do Storage.
-- =============================================================================
create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  m record;
  v_next uuid;
begin
  if v_uid is null then
    raise exception 'Faça login para excluir a conta.' using errcode = '42501';
  end if;

  for m in
    select mm.ministry_id from public.ministry_members mm
    where mm.profile_id = v_uid and mm.role = 'admin'
      and not exists (
        select 1 from public.ministry_members o
        where o.ministry_id = mm.ministry_id and o.role = 'admin' and o.profile_id <> v_uid
      )
  loop
    select o.profile_id into v_next from public.ministry_members o
    where o.ministry_id = m.ministry_id and o.profile_id <> v_uid
    order by (o.role = 'leader') desc, o.joined_at
    limit 1;
    if v_next is null then
      delete from public.ministries where id = m.ministry_id; -- ninguém mais no ministério
    else
      update public.ministry_members set role = 'admin' where ministry_id = m.ministry_id and profile_id = v_next;
    end if;
  end loop;

  delete from auth.users where id = v_uid;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
