-- =============================================================================
-- Louvor Hub — dados de exemplo (iguais às telas do protótipo)
--
-- Usuários (senha de todos: louvor123)
--   marcos@louvorhub.test  — Marcos Silva, Líder de Louvor
--   andre@louvorhub.test   — Pr. André (admin)
--   ana@ · camila@ · lucas@ · rafael@ · debora@ · thiago@louvorhub.test
--
-- As datas dos ensaios são calculadas a partir de hoje.
-- Os arquivos de áudio/foto do chat são enviados por `npm run seed:media`.
-- Músicas de terceiros trazem só a progressão de acordes (sem letra).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Usuários de autenticação
-- ---------------------------------------------------------------------------
create or replace function pg_temp.seed_user(p_id uuid, p_email text, p_name text, p_display text)
returns void language plpgsql as $$
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', p_email,
    extensions.crypt('louvor123', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', p_name, 'display_name', p_display),
    now(), now(), '', '', '', ''
  ) on conflict (id) do nothing;

  insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), p_id, p_id::text, 'email',
          jsonb_build_object('sub', p_id::text, 'email', p_email, 'email_verified', true),
          now(), now(), now())
  on conflict do nothing;
end $$;

select pg_temp.seed_user('00000000-0000-4000-8000-0000000000a1', 'marcos@louvorhub.test', 'Marcos Silva', 'Marcos Silva');
select pg_temp.seed_user('00000000-0000-4000-8000-0000000000a2', 'andre@louvorhub.test', 'André Souza', 'Pr. André');
select pg_temp.seed_user('00000000-0000-4000-8000-0000000000a3', 'ana@louvorhub.test', 'Ana Beatriz', 'Ana Beatriz');
select pg_temp.seed_user('00000000-0000-4000-8000-0000000000a4', 'camila@louvorhub.test', 'Camila Rocha', 'Camila Rocha');
select pg_temp.seed_user('00000000-0000-4000-8000-0000000000a5', 'lucas@louvorhub.test', 'Lucas Mendes', 'Lucas Mendes');
select pg_temp.seed_user('00000000-0000-4000-8000-0000000000a6', 'rafael@louvorhub.test', 'Rafael Costa', 'Rafael Costa');
select pg_temp.seed_user('00000000-0000-4000-8000-0000000000a7', 'debora@louvorhub.test', 'Débora Lima', 'Débora Lima');
select pg_temp.seed_user('00000000-0000-4000-8000-0000000000a8', 'thiago@louvorhub.test', 'Thiago Alves', 'Thiago Alves');

-- Perfis (criados pelo trigger) — cores e cargos do protótipo
update public.profiles p set color = v.color, title = v.title
from (values
  ('00000000-0000-4000-8000-0000000000a1'::uuid, 'brand', 'Líder de Louvor'),
  ('00000000-0000-4000-8000-0000000000a2'::uuid, 'cyan', 'Pastor'),
  ('00000000-0000-4000-8000-0000000000a3'::uuid, 'pink', null),
  ('00000000-0000-4000-8000-0000000000a4'::uuid, 'purple', null),
  ('00000000-0000-4000-8000-0000000000a5'::uuid, 'blue', null),
  ('00000000-0000-4000-8000-0000000000a6'::uuid, 'green', null),
  ('00000000-0000-4000-8000-0000000000a7'::uuid, 'orange', null),
  ('00000000-0000-4000-8000-0000000000a8'::uuid, 'amber', null)
) as v(id, color, title)
where p.id = v.id;

-- ---------------------------------------------------------------------------
-- Ministério e equipe
-- ---------------------------------------------------------------------------
insert into public.ministries (id, name, church, short_name, invite_code, created_by)
values ('10000000-0000-4000-8000-000000000001', 'Ministério de Louvor', 'IB Nova Vida', 'Nova Vida', 'NOVAVIDA-7K2',
        '00000000-0000-4000-8000-0000000000a2')
on conflict (id) do nothing;

insert into public.ministry_members (ministry_id, profile_id, role, instruments) values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a1', 'leader', '{Violão,Vocal}'),
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a2', 'admin',  '{Vocal}'),
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a3', 'member', '{Vocal}'),
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a4', 'member', '{Vocal}'),
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a5', 'member', '{Guitarra}'),
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a6', 'member', '{Baixo}'),
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a7', 'member', '{Teclado}'),
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a8', 'member', '{Bateria}')
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Repertório
-- ---------------------------------------------------------------------------
create or replace function pg_temp.prog(p_key text, p_intro text, p_verse text, p_chorus text)
returns text language sql as $$
  select format(E'{key: %s}\n\n{c: Intro}\n%s\n\n{start_of_verse: Verso}\n%s\n{end_of_verse}\n\n{start_of_chorus: Refrão}\n%s\n{end_of_chorus}\n\n# Letra não cadastrada — toque em "Editar Cifra" para completar.',
                p_key, p_intro, p_verse, p_chorus);
$$;

insert into public.songs (id, ministry_id, title, artist, original_key, key, bpm, capo, category, youtube_url, duration_sec, chordpro, times_played, created_by, updated_at) values
('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Bondade de Deus', 'Isaías Saad', 'A', 'A', 68, null, 'Adoração',
  'https://www.youtube.com/results?search_query=Bondade+de+Deus+Isa%C3%ADas+Saad', 330,
  pg_temp.prog('A', '[A] [E/G#] [F#m] [D]', E'[A] [E/G#] [F#m] [D]\n[A] [E] [D]', E'[D] [A/C#] [E] [F#m]\n[D] [E] [A]'), 31,
  '00000000-0000-4000-8000-0000000000a1', now() - interval '3 days'),
('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Graça que Alcança', 'Ministério Nova Vida', 'Bb', 'G', 72, 2, 'Adoração',
  'https://youtube.com/watch?v=graca-alcanca', 292,
  $cp${title: Graça que Alcança}
{artist: Ministério Nova Vida}
{key: G}

{c: Intro}
[G] [D/F#] [Em] [C]

{start_of_verse: Verso 1}
[G]Tua graça [D/F#]me encon[Em]trou
[C]No deserto [G]onde eu es[D]tava
[G]Teu amor [D/F#]me levan[Em]tou
[C]E a noite [D]se fez ma[G]nhã
{end_of_verse}

{start_of_chorus: Refrão}
[G]Graça que al[D]cança, a[Em]mor que não [C]falha
[G]Eu vou can[D]tar, eu vou can[C]tar
[Em]Tua bon[D]dade me se[C]gue
[G]Por toda a [D]minha vi[G]da
{end_of_chorus}

{start_of_verse: Verso 2}
[G]Quando o medo [D/F#]quis fi[Em]car
[C]Tua voz me [G]trouxe [D]calma
[G]Hoje eu sei [D/F#]onde es[Em]tou
[C]Teu abraço é [D]minha [G]casa
{end_of_verse}

{c: Final}
[C] [D] [G]$cp$, 12, '00000000-0000-4000-8000-0000000000a1', now() - interval '1 day'),
('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'Ousado Amor', 'Isaías Saad', 'G', 'G', 74, null, 'Adoração',
  'https://www.youtube.com/results?search_query=Ousado+Amor+Isa%C3%ADas+Saad', 360,
  pg_temp.prog('G', '[Em] [C] [G] [D]', E'[Em] [C] [G] [D]\n[Em] [C] [G] [D/F#]', E'[C] [G] [D] [Em]\n[C] [G] [D]'), 27,
  '00000000-0000-4000-8000-0000000000a1', now() - interval '12 days'),
('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'Raridade', 'Anderson Freire', 'C', 'C', 70, null, 'Celebração',
  'https://www.youtube.com/results?search_query=Raridade+Anderson+Freire', 300,
  pg_temp.prog('C', '[C] [G/B] [Am] [F]', E'[C] [G/B] [Am] [F]\n[C] [G] [F]', E'[F] [G] [Em] [Am]\n[F] [G] [C]'), 9,
  '00000000-0000-4000-8000-0000000000a1', now() - interval '40 days'),
('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', 'Deus de Promessas', 'Davi Sacer', 'F', 'F', 128, null, 'Celebração',
  'https://www.youtube.com/results?search_query=Deus+de+Promessas+Davi+Sacer', 280,
  pg_temp.prog('F', '[F] [C] [Dm] [Bb]', E'[F] [C/E] [Dm] [Bb]\n[F] [C] [Bb]', E'[Bb] [C] [Dm] [F]\n[Bb] [C] [F]'), 15,
  '00000000-0000-4000-8000-0000000000a1', now() - interval '25 days'),
('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000001', 'Lugar Secreto', 'Gabriela Rocha', 'B', 'B', 66, null, 'Adoração',
  'https://www.youtube.com/results?search_query=Lugar+Secreto+Gabriela+Rocha', 390,
  pg_temp.prog('B', '[B] [F#/A#] [G#m] [E]', E'[B] [F#] [G#m] [E]\n[B] [F#/A#] [E]', E'[E] [F#] [G#m] [B]\n[E] [F#] [B]'), 22,
  '00000000-0000-4000-8000-0000000000a1', now() - interval '8 days'),
('20000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000001', 'Aquieta Minh''alma', 'Ministério Zoe', 'E', 'E', 64, null, 'Ministração',
  'https://www.youtube.com/results?search_query=Aquieta+Minh%27alma+Minist%C3%A9rio+Zoe', 420,
  pg_temp.prog('E', '[E] [B/D#] [C#m] [A]', E'[E] [B] [C#m] [A]\n[E] [B/D#] [A]', E'[A] [B] [C#m] [E]\n[A] [B] [E]'), 18,
  '00000000-0000-4000-8000-0000000000a1', now() - interval '5 days'),
('20000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000001', 'Me Atraiu', 'Gabriela Rocha', 'D', 'D', 70, null, 'Adoração',
  'https://www.youtube.com/results?search_query=Me+Atraiu+Gabriela+Rocha', 330,
  pg_temp.prog('D', '[D] [A/C#] [Bm] [G]', E'[D] [A] [Bm] [G]\n[D] [A/C#] [G]', E'[G] [A] [Bm] [D]\n[G] [A] [D]'), 20,
  '00000000-0000-4000-8000-0000000000a1', now() - interval '15 days'),
('20000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000001', 'Noite Feliz', 'Tradicional', 'C', 'C', 60, null, 'Natal', null, 200,
  pg_temp.prog('C', '[C] [G7] [C]', E'[C] [G7] [C]\n[F] [C] [F] [C]', E'[G7] [C] [Am]\n[C] [G7] [C]'), 6,
  '00000000-0000-4000-8000-0000000000a1', now() - interval '2 days'),
('20000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000001', 'Ó Vinde, Fiéis', 'Tradicional', 'G', 'G', 92, null, 'Natal', null, 210,
  pg_temp.prog('G', '[G] [D] [G]', E'[G] [D/F#] [G] [C]\n[G] [D] [G]', E'[G] [C] [D] [G]\n[C] [D7] [G]'), 4,
  '00000000-0000-4000-8000-0000000000a1', now() - interval '2 days'),
('20000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000001', 'Em Memória de Ti', 'Ministério Nova Vida', 'D', 'D', 62, null, 'Ceia', null, 260,
  $cp${key: D}

{start_of_verse: Verso}
[D]Partimos o [A/C#]pão, lembra[Bm]mos de Ti
[G]Teu corpo entre[D]gue por a[A]mor
{end_of_verse}

{start_of_chorus: Refrão}
[G]Até que Tu [D]venhas
[Em]Nós vamos lem[A]brar
{end_of_chorus}$cp$, 3, '00000000-0000-4000-8000-0000000000a1', now() - interval '30 days')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Ensaios (datas relativas a hoje, fuso de Brasília)
-- ---------------------------------------------------------------------------
do $$
declare
  tz constant text := 'America/Sao_Paulo';
  today date := (now() at time zone tz)::date;
  d1 date; d2 date; d3 date; d4 date;
  -- próximo dia da semana `dow` a partir de `from_d`
begin
  d1 := (today + 2) + ((6 - extract(dow from today + 2)::int + 7) % 7);   -- sábado
  d2 := (d1 + 1) + ((3 - extract(dow from d1 + 1)::int + 7) % 7);         -- quarta seguinte
  d3 := (d2 + 1) + ((6 - extract(dow from d2 + 1)::int + 7) % 7);         -- sábado seguinte
  d4 := (d3 + 2) + ((6 - extract(dow from d3 + 2)::int + 7) % 7);         -- sábado depois

  insert into public.rehearsals (id, ministry_id, title, service_type, starts_at, ends_at, location, created_by) values
    ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Ensaio · Culto de Domingo', 'Culto de Domingo',
      (d1 + time '19:30') at time zone tz, (d1 + time '21:30') at time zone tz, 'Sala de Louvor', '00000000-0000-4000-8000-0000000000a1'),
    ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Ensaio Geral', 'Ensaio Geral',
      (d2 + time '20:00') at time zone tz, (d2 + time '22:00') at time zone tz, 'Sala de Louvor', '00000000-0000-4000-8000-0000000000a1'),
    ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'Culto de Santa Ceia', 'Culto de Santa Ceia',
      (d3 + time '19:00') at time zone tz, (d3 + time '21:00') at time zone tz, 'Templo', '00000000-0000-4000-8000-0000000000a1'),
    ('30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'Cantata de Natal', 'Cantata de Natal',
      (d4 + time '18:00') at time zone tz, (d4 + time '21:00') at time zone tz, 'Templo', '00000000-0000-4000-8000-0000000000a1')
  on conflict (id) do nothing;
end $$;

-- Setlists
insert into public.rehearsal_songs (rehearsal_id, song_id, position, key, tag) values
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 1, 'A', 'Abertura'),
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', 2, 'G', null),
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 3, 'G', 'Nova'),
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000006', 4, 'B', null),
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000007', 5, 'E', 'Ministração'),
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000008', 6, 'D', null),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000005', 1, 'F', 'Abertura'),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000004', 2, 'C', null),
  ('30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000011', 1, 'D', 'Ceia'),
  ('30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000002', 2, 'A', null),
  ('30000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000009', 1, 'C', 'Abertura'),
  ('30000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000010', 2, 'G', null)
on conflict do nothing;

-- Escalas (as 7 funções já foram criadas pelo trigger; aqui preenchemos)
update public.rehearsal_roles rr
set member_id = v.member_id, status = v.status::public.presence_status,
    responded_at = case when v.status = 'pending' then null else now() end
from (values
  -- Culto de Domingo — igual ao protótipo (Violão vago)
  ('30000000-0000-4000-8000-000000000001'::uuid, 'vocal_principal', '00000000-0000-4000-8000-0000000000a3'::uuid, 'confirmed'),
  ('30000000-0000-4000-8000-000000000001'::uuid, 'back_vocal',      '00000000-0000-4000-8000-0000000000a4'::uuid, 'pending'),
  ('30000000-0000-4000-8000-000000000001'::uuid, 'guitarra',        '00000000-0000-4000-8000-0000000000a5'::uuid, 'confirmed'),
  ('30000000-0000-4000-8000-000000000001'::uuid, 'baixo',           '00000000-0000-4000-8000-0000000000a6'::uuid, 'confirmed'),
  ('30000000-0000-4000-8000-000000000001'::uuid, 'teclado',         '00000000-0000-4000-8000-0000000000a7'::uuid, 'pending'),
  ('30000000-0000-4000-8000-000000000001'::uuid, 'bateria',         '00000000-0000-4000-8000-0000000000a8'::uuid, 'confirmed'),
  -- Ensaio Geral — Marcos confirmado
  ('30000000-0000-4000-8000-000000000002'::uuid, 'vocal_principal', '00000000-0000-4000-8000-0000000000a3'::uuid, 'confirmed'),
  ('30000000-0000-4000-8000-000000000002'::uuid, 'violao',          '00000000-0000-4000-8000-0000000000a1'::uuid, 'confirmed'),
  ('30000000-0000-4000-8000-000000000002'::uuid, 'bateria',         '00000000-0000-4000-8000-0000000000a8'::uuid, 'pending'),
  -- Santa Ceia — Marcos pendente
  ('30000000-0000-4000-8000-000000000003'::uuid, 'vocal_principal', '00000000-0000-4000-8000-0000000000a1'::uuid, 'pending'),
  ('30000000-0000-4000-8000-000000000003'::uuid, 'teclado',         '00000000-0000-4000-8000-0000000000a7'::uuid, 'confirmed'),
  -- Cantata — Marcos pendente
  ('30000000-0000-4000-8000-000000000004'::uuid, 'violao',          '00000000-0000-4000-8000-0000000000a1'::uuid, 'pending'),
  ('30000000-0000-4000-8000-000000000004'::uuid, 'back_vocal',      '00000000-0000-4000-8000-0000000000a4'::uuid, 'confirmed')
) as v(rehearsal_id, role, member_id, status)
where rr.rehearsal_id = v.rehearsal_id and rr.role = v.role::public.rehearsal_role_key;

-- ---------------------------------------------------------------------------
-- Chat do Culto de Domingo (como no protótipo)
-- ---------------------------------------------------------------------------
insert into public.messages (id, rehearsal_id, author_id, type, content, media_url, duration_sec, waveform, created_at) values
  ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a2', 'text',
   'Pessoal, ensaio confirmado para sábado às 19h30. Cheguem 15 min antes pra passar o som.', null, null, null, now() - interval '17 minutes'),
  ('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a3', 'audio',
   null, '30000000-0000-4000-8000-000000000001/seed-audio-ana.m4a', 42,
   '{0.35,0.6,0.85,0.5,0.7,0.95,0.6,0.4,0.75,0.9,0.55,0.35,0.65,0.8,1,0.7,0.45,0.6,0.85,0.5,0.4,0.7,0.9,0.6,0.35,0.55,0.8,0.65,0.45,0.7,0.5,0.3}', now() - interval '13 minutes'),
  ('40000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a1', 'text',
   'Show! Já subi a cifra de **Graça que Alcança** no tom de G.', null, null, null, now() - interval '9 minutes'),
  ('40000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a5', 'image',
   'Palco montado e pedaleira pronta pro ensaio!', '30000000-0000-4000-8000-000000000001/seed-palco.png', null, null, now() - interval '4 minutes'),
  ('40000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a1', 'audio',
   null, '30000000-0000-4000-8000-000000000001/seed-audio-marcos.m4a', 18,
   '{0.4,0.7,0.5,0.9,0.65,0.35,0.8,0.55,0.95,0.6,0.45,0.75,0.5,0.85,0.4,0.65,0.9,0.55,0.35,0.7,0.8,0.5,0.6,0.95,0.45,0.7,0.55,0.85,0.4,0.6,0.5,0.35}', now() - interval '1 minute'),
  ('40000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-0000000000a8', 'text',
   'Alguém tem a versão ao vivo de Deus de Promessas pra mandar aqui?', null, null, null, now() - interval '1 day'),
  ('40000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-0000000000a6', 'text',
   'Mando sim! Vou separar o link.', null, null, null, now() - interval '23 hours'),
  ('40000000-0000-4000-8000-000000000008', '30000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-0000000000a7', 'text',
   'Para a Ceia, que tal começarmos com Em Memória de Ti mais suave no teclado?', null, null, null, now() - interval '5 hours')
on conflict (id) do nothing;

insert into public.message_reads (message_id, profile_id, rehearsal_id) values
  ('40000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a1', '30000000-0000-4000-8000-000000000001'),
  ('40000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a3', '30000000-0000-4000-8000-000000000001'),
  ('40000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-0000000000a1', '30000000-0000-4000-8000-000000000001'),
  ('40000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-0000000000a2', '30000000-0000-4000-8000-000000000001'),
  ('40000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-0000000000a3', '30000000-0000-4000-8000-000000000001'),
  ('40000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-0000000000a1', '30000000-0000-4000-8000-000000000001'),
  ('40000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-0000000000a5', '30000000-0000-4000-8000-000000000001')
on conflict do nothing;

-- Avisos gerados pelos triggers durante o seed: ficam no histórico do app, sem push
update public.notifications set push_status = 'skipped', pushed_at = now() where push_status = 'pending';
update public.notifications set read_at = now() where kind in ('chat', 'new_rehearsal');
