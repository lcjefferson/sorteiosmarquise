create extension if not exists pgcrypto;

create table if not exists events (
  id uuid primary key,
  nome text not null,
  subtitulo text not null default 'Sorteios',
  ano integer not null,
  empresa text not null default 'Grupo Marquise',
  logo_url text not null,
  cover_url text not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_events_single_active on events (is_active) where is_active = true;

create table if not exists participants (
  id uuid primary key,
  event_id uuid not null references events (id) on delete cascade,
  nome text not null,
  setor text not null,
  empresa_filial text not null,
  cpf text not null,
  cpf_norm text not null,
  telefone text not null,
  telefone_norm text not null,
  created_at timestamptz not null default now(),
  unique (event_id, cpf_norm),
  unique (event_id, telefone_norm)
);

create table if not exists prizes (
  id uuid primary key,
  event_id uuid not null references events (id) on delete cascade,
  nome text not null,
  descricao text,
  ordem integer not null default 0,
  winner_id uuid references participants (id),
  drawn_at timestamptz
);

create table if not exists display_state (
  event_id uuid primary key references events (id) on delete cascade,
  phase text not null default 'idle',
  prize_id uuid references prizes (id),
  winner_id uuid references participants (id),
  countdown_ends_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists event_images (
  event_id uuid not null references events (id) on delete cascade,
  kind text not null,
  filename text not null,
  mime text not null,
  bytes bytea not null,
  primary key (event_id, kind, filename)
);

create index if not exists idx_prizes_event_ordem on prizes (event_id, ordem);
create index if not exists idx_participants_event_created on participants (event_id, created_at desc);

create table if not exists app_settings (
  key text primary key,
  value text not null
);
