import { randomUUID } from "crypto";
import type { DisplayPhase, DisplayState, Participant, Prize, Store } from "./types";
import { getSql } from "./db";
import { normalizePhone } from "./store-helpers";

type ParticipantRow = {
  id: string;
  nome: string;
  setor: string;
  empresa_filial: string;
  telefone: string;
  created_at: Date;
};

type PrizeRow = {
  id: string;
  nome: string;
  descricao: string | null;
  ordem: number;
  winner_id: string | null;
  drawn_at: Date | null;
};

type DisplayRow = {
  phase: DisplayPhase;
  prize_id: string | null;
  winner_id: string | null;
  countdown_ends_at: Date | null;
  updated_at: Date;
};

function mapParticipant(row: ParticipantRow): Participant {
  return {
    id: row.id,
    nome: row.nome,
    setor: row.setor,
    empresaFilial: row.empresa_filial,
    telefone: row.telefone,
    createdAt: row.created_at.toISOString(),
  };
}

function mapPrize(row: PrizeRow): Prize {
  return {
    id: row.id,
    nome: row.nome,
    descricao: row.descricao ?? undefined,
    ordem: row.ordem,
    winnerId: row.winner_id ?? undefined,
    drawnAt: row.drawn_at?.toISOString(),
  };
}

function mapDisplay(row: DisplayRow): DisplayState {
  return {
    phase: row.phase,
    prizeId: row.prize_id,
    winnerId: row.winner_id,
    countdownEndsAt: row.countdown_ends_at?.toISOString() ?? null,
    updatedAt: row.updated_at.toISOString(),
  };
}

export async function pgReadStore(): Promise<Store> {
  const sql = getSql();

  const participants = await sql<ParticipantRow[]>`
    select id, nome, setor, empresa_filial, telefone, created_at
    from participants
    order by created_at desc
  `;

  const prizes = await sql<PrizeRow[]>`
    select id, nome, descricao, ordem, winner_id, drawn_at from prizes
  `;

  const displayRows = await sql<DisplayRow[]>`
  select phase, prize_id, winner_id, countdown_ends_at, updated_at
  from display_state where id = 1
  `;

  const display: DisplayState = displayRows[0]
    ? mapDisplay(displayRows[0])
    : {
        phase: "idle",
        prizeId: null,
        winnerId: null,
        countdownEndsAt: null,
        updatedAt: new Date().toISOString(),
      };

  return {
    participants: participants.map(mapParticipant),
    prizes: prizes.map(mapPrize),
    display,
  };
}

export async function pgSaveDisplay(display: DisplayState): Promise<void> {
  const sql = getSql();
  await sql`
    insert into display_state (
      id, phase, prize_id, winner_id, countdown_ends_at, updated_at
    ) values (
      1,
      ${display.phase},
      ${display.prizeId},
      ${display.winnerId},
      ${display.countdownEndsAt},
      ${display.updatedAt}::timestamptz
    )
    on conflict (id) do update set
      phase = excluded.phase,
      prize_id = excluded.prize_id,
      winner_id = excluded.winner_id,
      countdown_ends_at = excluded.countdown_ends_at,
      updated_at = excluded.updated_at
  `;
}

export async function pgInsertParticipant(
  input: Omit<Participant, "id" | "createdAt">,
): Promise<{ participant?: Participant; duplicate?: boolean }> {
  const sql = getSql();
  const id = randomUUID();
  const telefone_norm = normalizePhone(input.telefone);
  const created_at = new Date();

  try {
    await sql`
      insert into participants (id, nome, setor, empresa_filial, telefone, telefone_norm, created_at)
      values (
        ${id},
        ${input.nome},
        ${input.setor},
        ${input.empresaFilial},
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
      nome: input.nome,
      setor: input.setor,
      empresaFilial: input.empresaFilial,
      telefone: input.telefone,
      createdAt: created_at.toISOString(),
    },
  };
}

export async function pgInsertPrize(
  nome: string,
  descricao: string | undefined,
  ordem: number,
): Promise<Prize> {
  const sql = getSql();
  const id = randomUUID();
  await sql`
    insert into prizes (id, nome, descricao, ordem)
    values (${id}, ${nome}, ${descricao ?? null}, ${ordem})
  `;
  return { id, nome, descricao, ordem };
}

export async function pgDeletePrize(id: string): Promise<{ ok: boolean; reason?: string }> {
  const sql = getSql();
  const rows = await sql<{ winner_id: string | null }[]>`
    select winner_id from prizes where id = ${id}
  `;
  if (rows.length === 0) return { ok: false, reason: "not_found" };
  if (rows[0].winner_id) return { ok: false, reason: "drawn" };
  await sql`delete from prizes where id = ${id}`;
  return { ok: true };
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