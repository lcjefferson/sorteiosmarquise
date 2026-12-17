import { randomUUID } from "crypto";
import type { DisplayPhase, DisplayState, Participant, Prize } from "./types";
import { getSql } from "./db";
import { duplicateParticipantIds, normalizeCpf, normalizePhone } from "./store-helpers";
import { pgGetActiveEvent } from "./events-pg";
import type { ActiveStoreView } from "./store";

type ParticipantRow = {
  id: string;
  event_id: string;
  nome: string;
  setor: string;
  empresa_filial: string;
  cpf: string;
  telefone: string;
  created_at: Date;
};

type PrizeRow = {
  id: string;
  event_id: string;
  nome: string;
  descricao: string | null;
  ordem: number;
  winner_id: string | null;
  drawn_at: Date | null;
};

type DisplayRow = {
  event_id: string;
  phase: DisplayPhase;
  prize_id: string | null;
  winner_id: string | null;
  countdown_ends_at: Date | null;
  updated_at: Date;
};

function mapParticipant(row: ParticipantRow): Participant {
  return {
    id: row.id,
    eventId: row.event_id,
    nome: row.nome,
    setor: row.setor,
    empresaFilial: row.empresa_filial,
    cpf: row.cpf,
    telefone: row.telefone,
    createdAt: row.created_at.toISOString(),
  };
}

function mapPrize(row: PrizeRow): Prize {
  return {
    id: row.id,
    eventId: row.event_id,
    nome: row.nome,
    descricao: row.descricao ?? undefined,
    ordem: row.ordem,
    winnerId: row.winner_id ?? undefined,
    drawnAt: row.drawn_at?.toISOString(),
  };
}

function mapDisplay(row: DisplayRow): DisplayState {
  return {
    eventId: row.event_id,
    phase: row.phase,
    prizeId: row.prize_id,
    winnerId: row.winner_id,
    countdownEndsAt: row.countdown_ends_at?.toISOString() ?? null,
    updatedAt: row.updated_at.toISOString(),
  };
}

export async function pgReadActiveStore(): Promise<ActiveStoreView> {
  const event = await pgGetActiveEvent();
  const sql = getSql();

  const participants = await sql<ParticipantRow[]>`
    select id, event_id, nome, setor, empresa_filial, cpf, telefone, created_at
    from participants where event_id = ${event.id}
    order by created_at desc
  `;

  const prizes = await sql<PrizeRow[]>`
    select id, event_id, nome, descricao, ordem, winner_id, drawn_at
    from prizes where event_id = ${event.id}
  `;

  const displayRows = await sql<DisplayRow[]>`
    select event_id, phase, prize_id, winner_id, countdown_ends_at, updated_at
    from display_state where event_id = ${event.id}
  `;

  const display: DisplayState = displayRows[0]
    ? mapDisplay(displayRows[0])
    : {
        eventId: event.id,
        phase: "idle",
        prizeId: null,
        winnerId: null,
        countdownEndsAt: null,
        updatedAt: new Date().toISOString(),
      };

  return {
    event,
    participants: participants.map(mapParticipant),
    prizes: prizes.map(mapPrize),
    display,
  };
}

export async function pgSaveDisplay(display: DisplayState): Promise<void> {
  const sql = getSql();
  await sql`
    insert into display_state (
      event_id, phase, prize_id, winner_id, countdown_ends_at, updated_at
    ) values (
      ${display.eventId},
      ${display.phase},
      ${display.prizeId},
      ${display.winnerId},
      ${display.countdownEndsAt},
      ${display.updatedAt}::timestamptz
    )
    on conflict (event_id) do update set
      phase = excluded.phase,
      prize_id = excluded.prize_id,
      winner_id = excluded.winner_id,
      countdown_ends_at = excluded.countdown_ends_at,
      updated_at = excluded.updated_at
  `;
}

export async function pgInsertParticipant(
  eventId: string,
  input: Omit<Participant, "id" | "createdAt" | "eventId">,
): Promise<{ participant?: Participant; duplicate?: boolean }> {
  const sql = getSql();
  const id = randomUUID();
  const cpf_norm = normalizeCpf(input.cpf);
  const telefone_norm = normalizePhone(input.telefone);
  const created_at = new Date();

  try {
    await sql`
      insert into participants (
        id, event_id, nome, setor, empresa_filial, cpf, cpf_norm, telefone, telefone_norm, created_at
      )
      values (
        ${id},
        ${eventId},
        ${input.nome},
        ${input.setor},
        ${input.empresaFilial},
        ${input.cpf},
        ${cpf_norm},
        ${input.telefone},
        ${telefone_norm},
        ${created_at}
      )
    `;
  } catch (err: unknown) {
    const code = (err as { code?: string }).code;
    if (code === "23505") return { duplicate: true };
    throw err;
  }

  return {
    participant: {
      id,
      eventId,
      nome: input.nome,
      setor: input.setor,
      empresaFilial: input.empresaFilial,
      cpf: input.cpf,
      telefone: input.telefone,
      createdAt: created_at.toISOString(),
    },
  };
}

export async function pgInsertPrize(
  eventId: string,
  nome: string,
  descricao: string | undefined,
  ordem: number,
): Promise<Prize> {
  const sql = getSql();
  const id = randomUUID();
  await sql`
    insert into prizes (id, event_id, nome, descricao, ordem)
    values (${id}, ${eventId}, ${nome}, ${descricao ?? null}, ${ordem})
  `;
  return { id, eventId, nome, descricao, ordem };
}

function pgIdleDisplay(eventId: string): DisplayState {
  return {
    eventId,
    phase: "idle",
    prizeId: null,
    winnerId: null,
    countdownEndsAt: null,
    updatedAt: new Date().toISOString(),
  };
}

export async function pgDeletePrize(eventId: string, id: string): Promise<{ ok: boolean; reason?: string }> {
  const sql = getSql();
  const rows = await sql<{ winner_id: string | null }[]>`
    select winner_id from prizes where id = ${id} and event_id = ${eventId}
  `;
  if (rows.length === 0) return { ok: false, reason: "not_found" };
  const winnerId = rows[0].winner_id;
  const displayRows = await sql<DisplayRow[]>`
    select event_id, phase, prize_id, winner_id, countdown_ends_at, updated_at
    from display_state where event_id = ${eventId}
  `;
  const display = displayRows[0] ? mapDisplay(displayRows[0]) : null;
  const resetDisplay =
    display &&
    (display.prizeId === id || (winnerId && display.winnerId === winnerId));
  await sql`delete from prizes where id = ${id} and event_id = ${eventId}`;
  if (resetDisplay) await pgSaveDisplay(pgIdleDisplay(eventId));
  return { ok: true };
}

export async function pgDeleteParticipant(
  eventId: string,
  id: string,
): Promise<{ ok: boolean; reason?: string }> {
  const sql = getSql();
  const rows = await sql<{ id: string }[]>`
    select id from participants where id = ${id} and event_id = ${eventId}
  `;
  if (rows.length === 0) return { ok: false, reason: "not_found" };
  await sql`
    update prizes
    set winner_id = null, drawn_at = null
    where event_id = ${eventId} and winner_id = ${id}
  `;
  const displayRows = await sql<DisplayRow[]>`
    select event_id, phase, prize_id, winner_id, countdown_ends_at, updated_at
    from display_state where event_id = ${eventId}
  `;
  const display = displayRows[0] ? mapDisplay(displayRows[0]) : null;
  if (display?.winnerId === id) {
    await pgSaveDisplay(pgIdleDisplay(eventId));
  }
  const deleted = await sql<{ id: string }[]>`
    delete from participants where id = ${id} and event_id = ${eventId} returning id
  `;
  if (deleted.length === 0) return { ok: false, reason: "not_found" };
  return { ok: true };
}

export async function pgRemoveDuplicateParticipants(
  eventId: string,
): Promise<{ removed: number }> {
  const view = await pgReadActiveStore();
  const removeIds = duplicateParticipantIds(view.participants, view.prizes);
  if (removeIds.length === 0) return { removed: 0 };
  for (const id of removeIds) {
    await pgDeleteParticipant(eventId, id);
  }
  return { removed: removeIds.length };
}

export async function pgDeleteAllParticipants(
  eventId: string,
): Promise<{ ok: boolean; deleted: number }> {
  const sql = getSql();
  const countRows = await sql<{ count: string }[]>`
    select count(*)::text as count from participants where event_id = ${eventId}
  `;
  const deleted = parseInt(countRows[0]?.count ?? "0", 10);
  await sql`
    update prizes
    set winner_id = null, drawn_at = null
    where event_id = ${eventId}
  `;
  await sql`delete from participants where event_id = ${eventId}`;
  await pgSaveDisplay(pgIdleDisplay(eventId));
  return { ok: true, deleted };
}

export async function pgCommitRaffleStart(
  prizeId: string,
  display: DisplayState,
  drawnAt: string,
  winnerId: string,
): Promise<void> {
  const sql = getSql();
  await sql`
    update prizes
    set winner_id = ${winnerId}, drawn_at = ${drawnAt}::timestamptz
    where id = ${prizeId}
  `;
  await pgSaveDisplay(display);
}