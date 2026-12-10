-- Atualiza instalações antigas (sem events / sem event_id). Idempotente.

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

alter table if exists participants add column if not exists event_id uuid references events (id) on delete cascade;
alter table if exists prizes add column if not exists event_id uuid references events (id) on delete cascade;

alter table if exists participants drop constraint if exists participants_telefone_norm_key;
drop index if exists idx_participants_event_phone;
create unique index if not exists idx_participants_event_phone on participants (event_id, telefone_norm);

insert into events (id, nome, subtitulo, ano, empresa, logo_url, cover_url, is_active)
select
  gen_random_uuid(),
  'Confra da Sede',
  'Sorteios',
  extract(year from now())::integer,
  'Grupo Marquise',
  '/logo-grupo-marquise.png',
  '/capa-confra-2026.jpg',
  true
where exists (select 1 from information_schema.tables where table_name = 'participants')
  and not exists (select 1 from events);

update participants p
set event_id = (select id from events where is_active order by created_at limit 1)
where p.event_id is null
  and exists (select 1 from events);

update prizes p
set event_id = (select id from events where is_active order by created_at limit 1)
where p.event_id is null
  and exists (select 1 from events);

create table if not exists display_state (
  event_id uuid primary key references events (id) on delete cascade,
  phase text not null default 'idle',
  prize_id uuid references prizes (id),
  winner_id uuid references participants (id),
  countdown_ends_at timestamptz,
  updated_at timestamptz not null default now()
);

insert into display_state (event_id, phase, updated_at)
select e.id, 'idle', now()
from events e
where not exists (select 1 from display_state d where d.event_id = e.id);

create table if not exists event_images (
  event_id uuid not null references events (id) on delete cascade,
  kind text not null,
  filename text not null,
  mime text not null,
  bytes bytea not null,
  primary key (event_id, kind, filename)
);

alter table if exists participants add column if not exists cpf text;
alter table if exists participants add column if not exists cpf_norm text;

update participants
set cpf = coalesce(nullif(cpf, ''), '—')
where cpf is null or cpf = '';

update participants
set cpf_norm = 'legacy-' || id::text
where cpf_norm is null or cpf_norm = '';

alter table if exists participants alter column cpf set not null;
alter table if exists participants alter column cpf_norm set not null;

drop index if exists idx_participants_event_cpf;
create unique index if not exists idx_participants_event_cpf on participants (event_id, cpf_norm);