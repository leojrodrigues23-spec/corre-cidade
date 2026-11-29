-- =============================================================================
-- Louvor Hub — schema
-- =============================================================================
create extension if not exists pgcrypto with schema extensions;

create type public.member_role as enum ('admin', 'leader', 'member');
create type public.presence_status as enum ('pending', 'confirmed', 'declined');
create type public.message_type as enum ('text', 'audio', 'image');
create type public.rehearsal_role_key as enum (
  'vocal_principal', 'back_vocal', 'guitarra', 'violao', 'baixo', 'teclado', 'bateria'
);

-- Ministérios (uma igreja pode ter um ministério de louvor; um usuário pode estar em vários)
create table public.ministries (
  id          uuid primary key default gen_random_uuid(),
  name        text not null default 'Ministério de Louvor' check (length(name) between 2 and 80),
  church      text not null check (length(church) between 2 and 80),
  short_name  text not null check (length(short_name) between 1 and 40),
  invite_code text not null unique,
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);

-- Perfil público de cada usuário (1:1 com auth.users)
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  full_name    text not null check (length(full_name) between 1 and 80),
  display_name text not null check (length(display_name) between 1 and 40),
  avatar_url   text,
  color        text not null default 'purple',
  title        text check (title is null or length(title) <= 60),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.ministry_members (
  ministry_id uuid not null references public.ministries (id) on delete cascade,
  profile_id  uuid not null references public.profiles (id) on delete cascade,
  role        public.member_role not null default 'member',
  instruments text[] not null default '{}',
  joined_at   timestamptz not null default now(),
  primary key (ministry_id, profile_id)
);
create index ministry_members_profile_idx on public.ministry_members (profile_id);

create table public.songs (
  id           uuid primary key default gen_random_uuid(),
  ministry_id  uuid not null references public.ministries (id) on delete cascade,
  title        text not null check (length(title) between 1 and 120),
  artist       text not null check (length(artist) between 1 and 120),
  original_key text not null,
  key          text not null,
  bpm          smallint check (bpm is null or bpm between 20 and 300),
  capo         smallint check (capo is null or capo between 0 and 12),
  category     text not null default 'Adoração'
               check (category in ('Adoração', 'Celebração', 'Ministração', 'Natal', 'Ceia')),
  youtube_url  text check (youtube_url is null or youtube_url ~* '^https?://'),
  duration_sec integer check (duration_sec is null or duration_sec > 0),
  chordpro     text not null default '',
  times_played integer not null default 0,
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index songs_ministry_idx on public.songs (ministry_id);

create table public.rehearsals (
  id           uuid primary key default gen_random_uuid(),
  ministry_id  uuid not null references public.ministries (id) on delete cascade,
  title        text not null check (length(title) between 1 and 120),
  service_type text not null check (length(service_type) between 1 and 80),
  starts_at    timestamptz not null,
  ends_at      timestamptz not null,
  location     text not null check (length(location) between 1 and 120),
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  constraint rehearsals_time_order check (ends_at > starts_at)
);
create index rehearsals_ministry_start_idx on public.rehearsals (ministry_id, starts_at);

-- Setlist: a mesma música pode ter um tom diferente em cada ensaio (key), sem alterar a cifra
create table public.rehearsal_songs (
  id           uuid primary key default gen_random_uuid(),
  rehearsal_id uuid not null references public.rehearsals (id) on delete cascade,
  song_id      uuid not null references public.songs (id) on delete cascade,
  position     integer not null check (position > 0),
  key          text not null,
  tag          text check (tag is null or length(tag) <= 30),
  unique (rehearsal_id, song_id)
);
create index rehearsal_songs_rehearsal_idx on public.rehearsal_songs (rehearsal_id, position);

-- Escala
create table public.rehearsal_roles (
  id           uuid primary key default gen_random_uuid(),
  rehearsal_id uuid not null references public.rehearsals (id) on delete cascade,
  role         public.rehearsal_role_key not null,
  member_id    uuid references public.profiles (id) on delete set null,
  status       public.presence_status not null default 'pending',
  responded_at timestamptz,
  unique (rehearsal_id, role)
);
create index rehearsal_roles_member_idx on public.rehearsal_roles (member_id);

-- Chat
create table public.messages (
  id           uuid primary key default gen_random_uuid(),
  rehearsal_id uuid not null references public.rehearsals (id) on delete cascade,
  author_id    uuid not null references public.profiles (id) on delete cascade,
  type         public.message_type not null default 'text',
  content      text check (content is null or length(content) <= 4000),
  -- caminho no bucket "chat-media" (o app gera URLs assinadas)
  media_url    text,
  duration_sec integer check (duration_sec is null or duration_sec between 0 and 900),
  waveform     real[],
  created_at   timestamptz not null default now(),
  constraint messages_has_body check (
    (type = 'text' and content is not null and length(trim(content)) > 0)
    or (type in ('audio', 'image') and media_url is not null)
  )
);
create index messages_rehearsal_created_idx on public.messages (rehearsal_id, created_at);

create table public.message_reads (
  message_id   uuid not null references public.messages (id) on delete cascade,
  profile_id   uuid not null references public.profiles (id) on delete cascade,
  -- desnormalizado para permitir filtro do Realtime por ensaio
  rehearsal_id uuid not null references public.rehearsals (id) on delete cascade,
  read_at      timestamptz not null default now(),
  primary key (message_id, profile_id)
);
create index message_reads_rehearsal_idx on public.message_reads (rehearsal_id);
create index message_reads_profile_idx on public.message_reads (profile_id);

create table public.notification_settings (
  profile_id              uuid primary key references public.profiles (id) on delete cascade,
  rehearsal_notifications boolean not null default true,
  chat_notifications      boolean not null default true,
  reminder_minutes        integer not null default 1440 check (reminder_minutes between 15 and 10080),
  updated_at              timestamptz not null default now()
);

-- Tokens do Expo Push (um usuário pode ter vários aparelhos)
create table public.push_tokens (
  token      text primary key,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  platform   text not null check (platform in ('ios', 'android', 'web')),
  updated_at timestamptz not null default now()
);
create index push_tokens_profile_idx on public.push_tokens (profile_id);
