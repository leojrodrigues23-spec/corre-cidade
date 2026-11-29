-- Testes de RLS / regras de negócio. Cada bloco roda como um usuário.
\set ON_ERROR_STOP on
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_user(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p::text, ''), false);
  if p is null then execute 'set role anon'; else execute 'set role authenticated'; end if;
end $$;
create or replace function pg_temp.check(cond boolean, msg text) returns void language plpgsql as $$
begin if not cond then raise exception 'FALHOU: %', msg; end if; raise notice 'ok - %', msg; end $$;
create or replace function pg_temp.fails(sql text, msg text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then raise notice 'ok - % (%)', msg, sqlerrm; return; end;
  raise exception 'FALHOU: % (deveria ter sido bloqueado)', msg;
end $$;

-- ids
\set marcos '''00000000-0000-4000-8000-0000000000a1'''
\set andre  '''00000000-0000-4000-8000-0000000000a2'''
\set ana    '''00000000-0000-4000-8000-0000000000a3'''
\set camila '''00000000-0000-4000-8000-0000000000a4'''
\set lucas  '''00000000-0000-4000-8000-0000000000a5'''
\set ministry '''10000000-0000-4000-8000-000000000001'''
\set domingo  '''30000000-0000-4000-8000-000000000001'''

-- Um intruso (usuário sem ministério)
reset role;
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-4000-8000-0000000000ff', 'intruso@x.test', '{"full_name":"Intruso"}');

-- ===== anon não vê nada
select pg_temp.as_user(null);
select pg_temp.fails('select * from public.songs', 'anon não lê músicas');

-- ===== intruso não vê o ministério
select pg_temp.as_user('00000000-0000-4000-8000-0000000000ff');
select pg_temp.check((select count(*) from public.songs) = 0, 'intruso não vê músicas');
select pg_temp.check((select count(*) from public.rehearsals) = 0, 'intruso não vê ensaios');
select pg_temp.check((select count(*) from public.messages) = 0, 'intruso não lê o chat');
select pg_temp.check((select count(*) from public.profiles) = 1, 'intruso só vê o próprio perfil');
select pg_temp.fails($$insert into public.messages (rehearsal_id, author_id, type, content) values ('30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000ff', 'text', 'oi')$$, 'intruso não escreve no chat');
select pg_temp.fails($$select public.join_ministry('CODIGO-ERRADO')$$, 'código inválido é recusado');
select pg_temp.check((select (public.join_ministry('novavida-7k2')).id) = :ministry, 'entra com código (sem diferenciar maiúsculas)');
select pg_temp.check((select role from public.ministry_members where profile_id = auth.uid()) = 'member', 'quem entra por código vira membro');
select pg_temp.check((select count(*) from public.songs) = 11, 'novo membro passa a ver o repertório');
select pg_temp.fails($$update public.ministry_members set role = 'admin' where profile_id = auth.uid()$$, 'membro não se promove');

select pg_temp.check((select extract(dow from starts_at at time zone 'America/Sao_Paulo') = 6 and starts_at > now() + interval '1 day' from public.rehearsals where id = :domingo), 'seed: próximo ensaio cai num sábado futuro');

-- ===== membro (Ana)
select pg_temp.as_user(:ana);
select pg_temp.check((select count(*) from public.rehearsals) = 4, 'membro vê os 4 ensaios');
select pg_temp.check((select count(*) from public.profiles) >= 8, 'membro vê perfis da equipe');
select pg_temp.fails($$insert into public.rehearsals (ministry_id, title, service_type, starts_at, ends_at, location) values ('10000000-0000-4000-8000-000000000001', 'x', 'x', now(), now() + interval '1 hour', 'x')$$, 'membro não cria ensaio');
update public.songs set title = 'hackeado' where id = '20000000-0000-4000-8000-000000000001';
select pg_temp.check((select title from public.songs where id = '20000000-0000-4000-8000-000000000001') = 'Bondade de Deus', 'membro não edita cifra');
update public.rehearsal_songs set key = 'C' where rehearsal_id = :domingo;
select pg_temp.check((select count(*) from public.rehearsal_songs where rehearsal_id = :domingo and key = 'C') = 0, 'membro não altera tom do setlist');
select pg_temp.fails($$select public.reorder_setlist('30000000-0000-4000-8000-000000000001', array[]::uuid[])$$, 'membro não reordena setlist');
-- Camila está pendente no Domingo; Ana não pode responder por ela
update public.rehearsal_roles set status = 'declined' where rehearsal_id = :domingo and role = 'back_vocal';
select pg_temp.check((select status from public.rehearsal_roles where rehearsal_id = :domingo and role = 'back_vocal') = 'pending', 'membro não responde pela escala de outro');
update public.rehearsal_roles set member_id = :ana where rehearsal_id = :domingo and role = 'violao';
select pg_temp.check((select member_id is null from public.rehearsal_roles where rehearsal_id = :domingo and role = 'violao'), 'membro não se escala sozinho');
insert into public.messages (rehearsal_id, author_id, type, content) values (:domingo, :ana, 'text', 'Chego às 19h!');
select pg_temp.check((select count(*) from public.messages where content = 'Chego às 19h!') = 1, 'membro escreve no chat');
select pg_temp.fails($$insert into public.messages (rehearsal_id, author_id, type, content) values ('30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a1', 'text', 'fingindo ser o Marcos')$$, 'não dá para mandar mensagem em nome de outro');
select pg_temp.fails($$insert into public.messages (rehearsal_id, author_id, type) values ('30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a3', 'audio')$$, 'áudio sem arquivo é recusado');

-- ===== Camila confirma a própria presença
select pg_temp.as_user(:camila);
update public.rehearsal_roles set status = 'confirmed' where rehearsal_id = :domingo and role = 'back_vocal';
select pg_temp.check((select status = 'confirmed' and responded_at is not null from public.rehearsal_roles where rehearsal_id = :domingo and role = 'back_vocal'), 'membro confirma a própria presença');
select pg_temp.fails($$update public.rehearsal_roles set role = 'bateria' where rehearsal_id = '30000000-0000-4000-8000-000000000001' and role = 'back_vocal'$$, 'membro não troca a própria função');

-- ===== líder (Marcos)
select pg_temp.as_user(:marcos);
select pg_temp.check((select public.unread_count(:ministry)) = 4, 'não lidas do Marcos (3 do seed + 1 da Ana)');
select public.mark_messages_read(array(select id from public.messages where rehearsal_id = :domingo));
select pg_temp.check((select public.unread_count(:ministry)) = 3, 'marcar como lidas zera o chat do Domingo');
insert into public.rehearsals (ministry_id, title, service_type, starts_at, ends_at, location)
values (:ministry, 'Ensaio · Culto de Jovens', 'Culto de Jovens', now() + interval '3 days', now() + interval '3 days 2 hours', 'Sala de Louvor');
select pg_temp.check((select count(*) from public.rehearsal_roles rr join public.rehearsals r on r.id = rr.rehearsal_id where r.title = 'Ensaio · Culto de Jovens') = 7, 'novo ensaio já nasce com as 7 funções');
select pg_temp.fails($$insert into public.rehearsals (ministry_id, title, service_type, starts_at, ends_at, location) values ('10000000-0000-4000-8000-000000000001', 'x', 'x', now(), now() - interval '1 hour', 'x')$$, 'término antes do início é recusado');
-- reordenar: inverte o setlist do Domingo
select public.reorder_setlist(:domingo, array(select id from public.rehearsal_songs where rehearsal_id = :domingo order by position desc));
select pg_temp.check((select s.title from public.rehearsal_songs rs join public.songs s on s.id = rs.song_id where rs.rehearsal_id = :domingo and rs.position = 1) = 'Me Atraiu', 'líder reordena setlist');
select from public.add_to_setlist(:domingo, '20000000-0000-4000-8000-000000000004', 'D', 'Encerramento');
select pg_temp.check((select position from public.rehearsal_songs where rehearsal_id = :domingo and song_id = '20000000-0000-4000-8000-000000000004') = 7, 'adiciona no fim do setlist');
select pg_temp.fails($$select public.add_to_setlist('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000004', 'D')$$, 'música repetida no setlist é recusada');
-- tom transposto salvo só no ensaio
update public.rehearsal_songs set key = 'Bb' where rehearsal_id = :domingo and song_id = '20000000-0000-4000-8000-000000000002';
select pg_temp.check((select key from public.songs where id = '20000000-0000-4000-8000-000000000002') = 'G', 'tom do ensaio não altera a música');
-- escalar alguém volta o status para pendente
update public.rehearsal_roles set member_id = :lucas where rehearsal_id = :domingo and role = 'violao';
select pg_temp.check((select status from public.rehearsal_roles where rehearsal_id = :domingo and role = 'violao') = 'pending', 'membro escalado começa pendente');
-- papéis
update public.ministry_members set role = 'leader' where profile_id = :ana;
select pg_temp.check((select role from public.ministry_members where profile_id = :ana) = 'leader', 'líder promove membro a líder');
select pg_temp.fails($$update public.ministry_members set role = 'admin' where profile_id = '00000000-0000-4000-8000-0000000000a3'$$, 'líder não cria admin');
select pg_temp.fails($$update public.ministry_members set role = 'member' where profile_id = '00000000-0000-4000-8000-0000000000a2'$$, 'líder não rebaixa admin');

-- ===== admin (Pr. André)
select pg_temp.as_user(:andre);
update public.ministry_members set role = 'admin' where profile_id = :ana;
select pg_temp.check((select role from public.ministry_members where profile_id = :ana) = 'admin', 'admin promove a admin');

-- ===== storage
select pg_temp.as_user(:lucas);
insert into storage.objects (bucket_id, name, owner_id) values ('chat-media', '30000000-0000-4000-8000-000000000001/foto.jpg', :lucas);
select pg_temp.check((select count(*) from storage.objects where name like '30000000-0000-4000-8000-000000000001/%') >= 1, 'membro envia e lê mídia do chat');
select pg_temp.fails($$insert into storage.objects (bucket_id, name, owner_id) values ('avatars', '00000000-0000-4000-8000-0000000000a1/x.png', '00000000-0000-4000-8000-0000000000a5')$$, 'não troca avatar de outro');
select pg_temp.as_user('00000000-0000-4000-8000-000000000099');
select pg_temp.check((select count(*) from storage.objects where bucket_id = 'chat-media') = 0, 'quem não é do ministério não vê mídia');

-- ===== preferências e push só do dono
select pg_temp.as_user(:marcos);
select pg_temp.check((select count(*) from public.notification_settings) = 1, 'vê só as próprias preferências');
insert into public.push_tokens (token, profile_id, platform) values ('ExponentPushToken[teste]', :marcos, 'ios');
select pg_temp.as_user(:ana);
select pg_temp.check((select count(*) from public.push_tokens) = 0, 'não vê tokens de outros');

reset role;
\echo '>>> TODOS OS TESTES PASSARAM'
