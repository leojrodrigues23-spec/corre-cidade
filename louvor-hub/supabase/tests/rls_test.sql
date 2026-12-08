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
select pg_temp.check((select public.join_ministry('novavida-7k2') ->> 'status') = 'joined', 'entra com código (sem diferenciar maiúsculas)');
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

-- ===== notificações
reset role;
select pg_temp.check((select count(*) from public.notifications where kind = 'new_rehearsal' and profile_id = :ana) >= 4, 'seed: Ana recebeu aviso de novos ensaios');
select pg_temp.check((select count(*) from public.notifications where kind = 'new_rehearsal' and profile_id = :marcos and body like 'Ensaio · Culto de Domingo%') = 0, 'quem cria o ensaio não é avisado');
select pg_temp.check((select body from public.notifications where kind = 'new_rehearsal' and profile_id = :ana and url = '/ensaio/30000000-0000-4000-8000-000000000001') ~ '^Ensaio · Culto de Domingo · sáb, \d+/12 às 19:30 · Sala de Louvor$', 'texto do aviso de ensaio em pt-BR e no fuso de Brasília');
select pg_temp.check((select count(*) from public.notifications where kind = 'scheduled' and profile_id = :lucas and url like '%?aba=escala') >= 1, 'escalado recebe aviso com link para a escala');
select pg_temp.check((select count(*) from public.notifications where kind = 'chat' and body = 'Ana Beatriz: Chego às 19h!') = 8, 'mensagem avisa os outros 8 do ministério (7 do seed + quem entrou por código)');
select pg_temp.check((select count(*) from public.notifications where kind = 'chat' and profile_id = :ana and body like 'Ana Beatriz:%') = 0, 'autor não é avisado da própria mensagem');
select pg_temp.check((select count(*) from public.notifications where kind = 'chat' and body like 'Ana Beatriz: 🎤%') >= 1, 'áudio aparece como mensagem de voz');

-- preferências: Camila desliga o chat e define lembrete de 1 semana
update public.notification_settings set chat_notifications = false, reminder_minutes = 10080 where profile_id = :camila;
insert into public.messages (rehearsal_id, author_id, type, content) values (:domingo, :ana, 'text', 'Outra mensagem');
select pg_temp.check((select count(*) from public.notifications where profile_id = :camila and body = 'Ana Beatriz: Outra mensagem') = 0, 'quem desligou o chat não é avisado');

-- lembretes
select pg_temp.check(public.enqueue_reminders() > 0, 'lembretes são criados');
select pg_temp.check((select count(*) from public.notifications where kind = 'reminder' and profile_id = :camila) >= 1, 'lembrete respeita o prazo de 1 semana da Camila');
select pg_temp.check((select count(*) from public.notifications where kind = 'reminder' and profile_id = :ana and url = '/ensaio/30000000-0000-4000-8000-000000000003') = 0, 'com prazo padrão (1 dia) ainda não lembra de ensaio distante');
select pg_temp.check(public.enqueue_reminders() = 0, 'lembrete não duplica');
update public.rehearsal_roles set status = 'declined' where rehearsal_id = :domingo and role = 'teclado';
delete from public.notifications where kind = 'reminder';
select public.enqueue_reminders();
select pg_temp.check((select count(*) from public.notifications where kind = 'reminder' and profile_id = '00000000-0000-4000-8000-0000000000a7' and url = '/ensaio/30000000-0000-4000-8000-000000000001') = 0, 'quem recusou não recebe lembrete');

-- fila de push
insert into public.push_tokens (token, profile_id, platform) values ('ExponentPushToken[ana]', :ana, 'android');
select pg_temp.check((select count(*) from public.pending_pushes(1000) where token = 'ExponentPushToken[ana]') > 0, 'pendências do push incluem o token da Ana');
select public.skip_pushes_without_token();
select pg_temp.check((select count(*) from public.notifications where push_status = 'pending' and profile_id not in (select profile_id from public.push_tokens)) = 0, 'sem aparelho registrado: notificação fica só no app');

-- RLS das notificações
select pg_temp.as_user(:ana);
select pg_temp.check((select count(*) from public.notifications where profile_id <> auth.uid()) = 0, 'cada um vê só as próprias notificações');
update public.notifications set read_at = now() where profile_id = auth.uid();
select pg_temp.check((select count(*) from public.notifications where read_at is null) = 0, 'marca como lidas');
select pg_temp.fails($$select public.enqueue_reminders()$$, 'usuário não dispara lembretes manualmente');
select pg_temp.fails($$insert into public.notifications (profile_id, kind, title, body) values ('00000000-0000-4000-8000-0000000000a1', 'chat', 'x', 'spam')$$, 'usuário não cria notificação para outro');

-- ===== convite com aprovação
reset role;
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-4000-8000-0000000000fe', 'novo@x.test', '{"full_name":"Pedro Novo"}');
select pg_temp.as_user('00000000-0000-4000-8000-0000000000ff'); -- entrou como membro lá em cima
update public.ministries set join_requires_approval = true where id = :ministry;
select pg_temp.check((select not join_requires_approval from public.ministries where id = :ministry), 'membro não muda a regra de entrada');
select pg_temp.fails($$select public.list_join_requests('10000000-0000-4000-8000-000000000001')$$, 'membro não vê pedidos');
select pg_temp.as_user(:andre);
update public.ministries set join_requires_approval = true where id = :ministry;
select pg_temp.check((select join_requires_approval from public.ministries where id = :ministry), 'admin liga a aprovação');
select pg_temp.as_user('00000000-0000-4000-8000-0000000000fe');
select pg_temp.check((select public.join_ministry('NOVAVIDA-7K2') ->> 'status') = 'pending', 'com aprovação, o convite vira pedido');
select pg_temp.check((select public.join_ministry('NOVAVIDA-7K2') ->> 'status') = 'pending', 'pedir de novo não duplica');
select pg_temp.check((select count(*) from public.songs) = 0, 'quem aguarda não vê o repertório');
select pg_temp.check((select count(*) from public.rehearsals) = 0, 'quem aguarda não vê ensaios');
select pg_temp.check((select church from public.my_join_requests()) = 'IB Nova Vida', 'quem aguarda vê o próprio pedido');
select pg_temp.fails($$select public.respond_join_request('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000fe', true)$$, 'não se autoaprova');
select pg_temp.as_user(:andre);
select pg_temp.check((select count(*) from public.notifications where kind = 'join_request') = 1, 'admin recebe aviso do pedido');
select pg_temp.check((select full_name from public.list_join_requests(:ministry)) = 'Pedro Novo', 'admin vê o pedido com o nome');
select public.respond_join_request(:ministry, '00000000-0000-4000-8000-0000000000fe', true);
select pg_temp.as_user('00000000-0000-4000-8000-0000000000fe');
select pg_temp.check((select count(*) from public.songs) = 11, 'aceito, passa a ver o repertório');
select pg_temp.check((select role from public.ministry_members where profile_id = auth.uid()) = 'member', 'aceito entra como membro');
select pg_temp.check((select count(*) from public.notifications where kind = 'join_approved') = 1, 'recebe aviso de aprovado');
select pg_temp.check((select count(*) from public.my_join_requests()) = 0, 'pedido some depois de aceito');
select pg_temp.as_user(:andre);
select pg_temp.fails($$select public.respond_join_request('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000fe', true)$$, 'pedido já respondido não existe mais');
update public.ministries set join_requires_approval = false where id = :ministry;

-- ===== sugestões e novidades
reset role;
insert into public.app_admins (profile_id) values (:marcos);
select pg_temp.as_user(:ana);
insert into public.feature_suggestions (title, details) values ('Metrônomo no ensaio', 'Tocar o BPM da música');
select pg_temp.check((select count(*) from public.feature_suggestions) = 1, 'pessoa vê a própria sugestão');
select pg_temp.fails($$insert into public.feature_suggestions (title, status) values ('Furar a fila', 'done')$$, 'não cria sugestão já adotada');
select pg_temp.fails($$insert into public.feature_suggestions (title, profile_id) values ('Em nome de outro', '00000000-0000-4000-8000-0000000000a5')$$, 'não sugere em nome de outro');
select pg_temp.fails($$select public.admin_list_suggestions()$$, 'membro não lista todas as sugestões');
select pg_temp.fails($$select public.adopt_suggestion((select id from public.feature_suggestions limit 1), 'x x', 'y')$$, 'membro não adota sugestão');
update public.feature_suggestions set status = 'done';
select pg_temp.check((select status from public.feature_suggestions limit 1) = 'new', 'membro não muda o status');
select pg_temp.check((select count(*) from public.app_updates) >= 4, 'todos veem as novidades');
select pg_temp.fails($$insert into public.app_updates (title, body) values ('Falsa', 'x')$$, 'membro não publica novidade');
select pg_temp.as_user(:lucas);
select pg_temp.check((select count(*) from public.feature_suggestions) = 0, 'ninguém vê a sugestão dos outros');
select pg_temp.as_user(:marcos);
select pg_temp.check((select author_name from public.admin_list_suggestions() where title = 'Metrônomo no ensaio') is not null, 'admin do app vê sugestões com autor');
select public.adopt_suggestion((select id from public.feature_suggestions where title = 'Metrônomo no ensaio'), 'Metrônomo', 'Agora o ensaio tem metrônomo.');
select pg_temp.check(exists (select 1 from public.app_updates where suggestion_id is not null), 'adotar publica a novidade');
select pg_temp.as_user(:ana);
select pg_temp.check((select status from public.feature_suggestions limit 1) = 'done', 'autor vê a sugestão adotada');
select pg_temp.check(exists (select 1 from public.notifications where kind = 'suggestion'), 'autor recebe aviso');

-- ===== integrantes cadastrados pelo nome
reset role;
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000fd', 'rita@x.test', now(), '{"full_name":"Rita"}'),
  ('00000000-0000-4000-8000-0000000000fc', 'joao@x.test', now(), '{"full_name":"João"}'),
  ('00000000-0000-4000-8000-0000000000fb', 'naoconfirmado@x.test', null, '{"full_name":"Sem Confirmar"}');
select pg_temp.as_user(:camila);
select pg_temp.fails($$insert into public.pending_members (ministry_id, name) values ('10000000-0000-4000-8000-000000000001', 'X')$$, 'membro não cadastra integrante');
select pg_temp.as_user(:marcos);
select pg_temp.fails($$insert into public.pending_members (ministry_id, name, role) values ('10000000-0000-4000-8000-000000000001', 'Chefe', 'admin')$$, 'líder não cadastra administrador');
insert into public.pending_members (ministry_id, name, title, instruments, email, phone)
  values (:ministry, '  Rita ', 'Back vocal', '{Vocal}', ' RITA@x.test ', '(11) 99999-0000');
insert into public.pending_members (ministry_id, name, title, role, instruments) values (:ministry, 'João', 'Bateria', 'leader', '{Bateria}');
insert into public.pending_members (ministry_id, name, email) values (:ministry, 'Sem Confirmar', 'naoconfirmado@x.test');
select pg_temp.check((select email from public.pending_members where name = 'Rita') = 'rita@x.test', 'e-mail normalizado');
select pg_temp.check((select phone from public.pending_members where name = 'Rita') = '5511999990000', 'WhatsApp com DDI 55');
select pg_temp.check((select length(token) from public.pending_members where name = 'João') = 10, 'cada integrante ganha um código individual');
select pg_temp.as_user(:camila);
select pg_temp.check((select count(*) from public.pending_members) = 0, 'membro não vê os cadastrados');
select pg_temp.as_user(null);
select pg_temp.check((select public.peek_invite((select token from public.pending_members where name = 'João')) is null), 'sem acesso direto à tabela');
reset role;
select set_config('test.joao_token', (select token from public.pending_members where name = 'João'), false);
select pg_temp.as_user(null);
select pg_temp.check((select public.peek_invite(current_setting('test.joao_token')) ->> 'name') = 'João', 'convite individual mostra o nome antes do login');
-- João entra pelo link individual (mesmo com aprovação ligada)
reset role;
update public.ministries set join_requires_approval = true where id = :ministry;
select pg_temp.as_user('00000000-0000-4000-8000-0000000000fc');
select pg_temp.check((select public.join_ministry(lower(current_setting('test.joao_token'))) ->> 'status') = 'joined', 'link individual entra direto');
select pg_temp.check((select role from public.ministry_members where profile_id = auth.uid()) = 'leader', 'entra com o papel cadastrado');
select pg_temp.check((select instruments from public.ministry_members where profile_id = auth.uid()) = '{Bateria}', 'entra com as funções cadastradas');
select pg_temp.check((select title from public.profiles where id = auth.uid()) = 'Bateria', 'título vai para o perfil');
select pg_temp.fails($$select public.join_ministry(current_setting('test.joao_token'))$$, 'link individual só vale uma vez');
-- Rita cria a conta com o e-mail cadastrado: entra sozinha
select pg_temp.as_user('00000000-0000-4000-8000-0000000000fd');
select pg_temp.check(public.claim_invites_by_email() = 1, 'e-mail cadastrado entra automaticamente');
select pg_temp.check((select instruments from public.ministry_members where profile_id = auth.uid()) = '{Vocal}', 'Rita entra com Vocal');
-- e-mail não confirmado não reivindica
select pg_temp.as_user('00000000-0000-4000-8000-0000000000fb');
select pg_temp.check(public.claim_invites_by_email() = 0, 'e-mail não confirmado não entra sozinho');
select pg_temp.check((select public.join_ministry('NOVAVIDA-7K2') ->> 'status') = 'pending', 'e-mail não confirmado segue a regra de aprovação');
select pg_temp.as_user(:marcos);
select pg_temp.check((select count(*) from public.pending_members) = 1, 'cadastros usados somem da lista');
select pg_temp.fails($$select public.claim_pending_member(null, null)$$, 'função interna bloqueada');
reset role;
update public.ministries set join_requires_approval = false where id = :ministry;
delete from public.join_requests;

-- ===== escala flexível (várias vagas e quem ainda não entrou)
reset role;
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000fa', 'simone@x.test', now(), '{"full_name":"Simone"}');
select pg_temp.as_user(:marcos);
insert into public.pending_members (ministry_id, name, title, instruments) values (:ministry, 'Simone', 'Back vocal', '{Vocal}');
insert into public.rehearsal_roles (rehearsal_id, role) values (:domingo, 'back_vocal'), (:domingo, 'back_vocal');
select pg_temp.check((select count(*) from public.rehearsal_roles where rehearsal_id = :domingo and role = 'back_vocal') = 3, 'ensaio aceita 3 vagas de back vocal');
update public.rehearsal_roles set pending_member_id = (select id from public.pending_members where name = 'Simone')
 where id = (select id from public.rehearsal_roles where rehearsal_id = :domingo and role = 'back_vocal' and member_id is null order by created_at, id limit 1);
select pg_temp.check((select count(*) from public.rehearsal_roles where guest_name = 'Simone') = 1, 'líder escala quem ainda não entrou');
select pg_temp.fails($$update public.rehearsal_roles set guest_name = 'Outro', pending_member_id = null, member_id = '00000000-0000-4000-8000-0000000000a5' where guest_name = 'Simone' and false; insert into public.rehearsal_roles (rehearsal_id, role, pending_member_id) values ('30000000-0000-4000-8000-000000000001', 'baixo', gen_random_uuid())$$, 'não escala cadastro inexistente');
update public.pending_members set name = 'Simone Alves' where name = 'Simone';
select pg_temp.check((select count(*) from public.rehearsal_roles where guest_name = 'Simone Alves') = 1, 'nome na escala acompanha o cadastro');
select pg_temp.as_user(:camila);
select pg_temp.check((select count(*) from public.rehearsal_roles where guest_name = 'Simone Alves') = 1, 'membro vê o nome de quem ainda não entrou');
select pg_temp.check((select count(*) from public.pending_members) = 0, 'mas não vê e-mail, telefone nem código');
select pg_temp.as_user('00000000-0000-4000-8000-0000000000fa');
reset role;
select set_config('test.simone_token', (select token from public.pending_members where name = 'Simone Alves'), false);
select pg_temp.as_user('00000000-0000-4000-8000-0000000000fa');
select pg_temp.check((select public.join_ministry(current_setting('test.simone_token')) ->> 'status') = 'joined', 'Simone entra pelo link');
select pg_temp.check((select count(*) from public.rehearsal_roles where member_id = auth.uid() and role = 'back_vocal') = 1, 'Simone já encontra a escala dela');
select pg_temp.check((select count(*) from public.rehearsal_roles where guest_name is not null) = 0, 'vaga deixa de ser de convidado');
update public.rehearsal_roles set status = 'confirmed' where member_id = auth.uid();
select pg_temp.check((select status from public.rehearsal_roles where member_id = auth.uid()) = 'confirmed', 'Simone confirma presença');
update public.rehearsal_roles set member_id = auth.uid() where role = 'bateria' and rehearsal_id = :domingo;
select pg_temp.check((select count(*) from public.rehearsal_roles where member_id = auth.uid()) = 1, 'convidada não se escala em outra função');
select pg_temp.as_user(:marcos);
insert into public.pending_members (ministry_id, name) values (:ministry, 'Temporário');
update public.rehearsal_roles set pending_member_id = (select id from public.pending_members where name = 'Temporário')
 where id = (select id from public.rehearsal_roles where rehearsal_id = :domingo and role = 'back_vocal' and member_id is null and pending_member_id is null limit 1);
delete from public.pending_members where name = 'Temporário';
select pg_temp.check((select count(*) from public.rehearsal_roles where guest_name is not null or pending_member_id is not null) = 0, 'remover o cadastro libera a vaga');
delete from public.rehearsal_roles where rehearsal_id = :domingo and role = 'back_vocal' and member_id is null;
select pg_temp.check((select count(*) from public.rehearsal_roles where rehearsal_id = :domingo and role = 'back_vocal') >= 1, 'líder remove vagas extras');
reset role;

-- ===== áudio das músicas
select pg_temp.as_user(:marcos);
select pg_temp.fails($$update public.songs set audio_path = 'outro-ministerio/x.m4a' where ministry_id = '10000000-0000-4000-8000-000000000001'$$, 'áudio fica na pasta do próprio ministério');
insert into storage.objects (bucket_id, name, owner_id) values ('song-audio', :ministry || '/musica/ref.m4a', auth.uid()::text);
select pg_temp.check((select count(*) from storage.objects where bucket_id = 'song-audio') = 1, 'líder envia áudio');
update public.songs set audio_path = :ministry || '/musica/ref.m4a', beat_map = '{"beats":[0.5,1.0,1.5],"downbeat":0,"bpm":120}' where id = (select id from public.songs where ministry_id = :ministry order by id limit 1);
select pg_temp.check((select count(*) from public.songs where beat_map is not null) = 1, 'líder salva o mapa de batidas');
update public.songs set audio_path = :ministry || '/musica/outro.m4a' where beat_map is not null;
select pg_temp.check((select count(*) from public.songs where beat_map is not null) = 0, 'trocar o áudio apaga o mapa antigo');
select pg_temp.fails($$update public.songs set beat_map = '{"beats":"x"}' where ministry_id = '10000000-0000-4000-8000-000000000001'$$, 'mapa de batidas com formato errado é recusado');
select pg_temp.as_user(:camila);
select pg_temp.check((select count(*) from storage.objects where bucket_id = 'song-audio') = 1, 'membro ouve o áudio');
select pg_temp.fails($$insert into storage.objects (bucket_id, name) values ('song-audio', '10000000-0000-4000-8000-000000000001/musica/b.m4a')$$, 'membro não envia áudio');
reset role;

-- ===== excluir conta
select pg_temp.as_user(:andre);
select public.delete_my_account();
reset role;
select pg_temp.check(not exists (select 1 from auth.users where id = :andre), 'admin exclui a própria conta');
select pg_temp.check((select count(*) from public.ministry_members where ministry_id = :ministry and role = 'admin') >= 1, 'ministério continua com admin');
select pg_temp.check(not exists (select 1 from public.messages where author_id = :andre), 'mensagens da conta excluída somem');
select pg_temp.as_user(null);
select pg_temp.fails($$select public.delete_my_account()$$, 'sem login não exclui conta');

reset role;
\echo '>>> TODOS OS TESTES PASSARAM'
