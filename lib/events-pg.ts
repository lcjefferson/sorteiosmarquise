import { randomUUID } from "crypto";
import type { ConfraEvent } from "./types";
import { buildDefaultEvent, DEFAULT_COVER_URL, DEFAULT_LOGO_URL } from "./event-defaults";
import { getSql } from "./db";

type EventRow = {
  id: string;
  nome: string;
  subtitulo: string;
  ano: number;
  empresa: string;
  logo_url: string;
  cover_url: string;
  is_active: boolean;
  created_at: Date;
};

function mapEvent(row: EventRow): ConfraEvent {
  return {
    id: row.id,
    nome: row.nome,
    subtitulo: row.subtitulo,
    ano: row.ano,
    empresa: row.empresa,
    logoUrl: row.logo_url,
    coverUrl: row.cover_url,
    isActive: row.is_active,
    createdAt: row.created_at.toISOString(),
  };
}

export async function pgEnsureDefaultEvent(): Promise<ConfraEvent> {
  const sql = getSql();
  const rows = await sql<EventRow[]>`select * from events order by created_at asc limit 1`;
  if (rows[0]) {
    const active = await sql<EventRow[]>`select * from events where is_active limit 1`;
    if (!active[0]) {
      await sql`update events set is_active = false`;
      await sql`update events set is_active = true where id = ${rows[0].id}`;
      rows[0].is_active = true;
    }
    await sql`
      insert into display_state (event_id, phase, updated_at)
      values (${rows[0].id}, 'idle', now())
      on conflict (event_id) do nothing
    `;
    return mapEvent(rows[0]);
  }

  const ev = buildDefaultEvent({ id: randomUUID(), isActive: true });
  await sql`
    insert into events (id, nome, subtitulo, ano, empresa, logo_url, cover_url, is_active, created_at)
    values (
      ${ev.id},
      ${ev.nome},
      ${ev.subtitulo},
      ${ev.ano},
      ${ev.empresa},
      ${DEFAULT_LOGO_URL},
      ${DEFAULT_COVER_URL},
      true,
      ${ev.createdAt}::timestamptz
    )
  `;
  await sql`
    insert into display_state (event_id, phase, updated_at)
    values (${ev.id}, 'idle', now())
  `;
  return ev;
}

export async function pgGetEventById(id: string): Promise<ConfraEvent | null> {
  const sql = getSql();
  const rows = await sql<EventRow[]>`select * from events where id = ${id} limit 1`;
  return rows[0] ? mapEvent(rows[0]) : null;
}

export async function pgGetActiveEvent(): Promise<ConfraEvent> {
  const sql = getSql();
  const rows = await sql<EventRow[]>`select * from events where is_active limit 1`;
  if (rows[0]) return mapEvent(rows[0]);
  return pgEnsureDefaultEvent();
}

export async function pgListEvents(): Promise<ConfraEvent[]> {
  const sql = getSql();
  const rows = await sql<EventRow[]>`select * from events order by ano desc, created_at desc`;
  return rows.map(mapEvent);
}

export async function pgCreateEvent(input: {
  nome: string;
  subtitulo: string;
  ano: number;
  empresa: string;
}): Promise<ConfraEvent> {
  const sql = getSql();
  const id = randomUUID();
  const createdAt = new Date();
  await sql`
    insert into events (id, nome, subtitulo, ano, empresa, logo_url, cover_url, is_active, created_at)
    values (
      ${id},
      ${input.nome},
      ${input.subtitulo},
      ${input.ano},
      ${input.empresa},
      ${DEFAULT_LOGO_URL},
      ${DEFAULT_COVER_URL},
      false,
      ${createdAt}
    )
  `;
  await sql`
    insert into display_state (event_id, phase, updated_at)
    values (${id}, 'idle', ${createdAt})
  `;
  return {
    id,
    nome: input.nome,
    subtitulo: input.subtitulo,
    ano: input.ano,
    empresa: input.empresa,
    logoUrl: DEFAULT_LOGO_URL,
    coverUrl: DEFAULT_COVER_URL,
    isActive: false,
    createdAt: createdAt.toISOString(),
  };
}

export async function pgUpdateEvent(
  id: string,
  patch: Partial<Pick<ConfraEvent, "nome" | "subtitulo" | "ano" | "empresa" | "logoUrl" | "coverUrl">>,
): Promise<ConfraEvent | null> {
  const sql = getSql();
  const current = await sql<EventRow[]>`select * from events where id = ${id}`;
  if (!current[0]) return null;
  const c = mapEvent(current[0]);
  const next = {
    nome: patch.nome ?? c.nome,
    subtitulo: patch.subtitulo ?? c.subtitulo,
    ano: patch.ano ?? c.ano,
    empresa: patch.empresa ?? c.empresa,
    logoUrl: patch.logoUrl ?? c.logoUrl,
    coverUrl: patch.coverUrl ?? c.coverUrl,
  };
  await sql`
    update events set
      nome = ${next.nome},
      subtitulo = ${next.subtitulo},
      ano = ${next.ano},
      empresa = ${next.empresa},
      logo_url = ${next.logoUrl},
      cover_url = ${next.coverUrl}
    where id = ${id}
  `;
  const rows = await sql<EventRow[]>`select * from events where id = ${id}`;
  return rows[0] ? mapEvent(rows[0]) : null;
}

export async function pgActivateEvent(id: string): Promise<void> {
  const sql = getSql();
  await sql`update events set is_active = false`;
  await sql`update events set is_active = true where id = ${id}`;
}