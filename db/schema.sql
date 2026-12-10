create extension if not exists pgcrypto;

create table if not exists participants (
  id uuid primary key,
  nome text not null,
  setor text not null,
  empresa_filial text not null,
  telefone text not null,
  telefone_norm text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists prizes (
  id uuid primary key,
  nome text not null,
  descricao text,
  ordem integer not null default 0,
  winner_id uuid references participants (id),
  drawn_at timestamptz
);

create table if not exists display_state (
  id integer primary key check (id = 1),
  phase text not null default 'idle',
  prize_id uuid references prizes (id),
  winner_id uuid references participants (id),
  countdown_ends_at timestamptz,
  updated_at timestamptz not null default now()
);

insert into display_state (id, phase)
values (1, 'idle')
on conflict (id) do nothing;

create index if not exists idx_prizes_ordem on prizes (ordem);
create index if not exists idx_participants_created on participants (created_at desc);