import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { DisplayState, Participant, Prize, Store } from "./types";
import { duplicateParticipantIds, normalizeCpf, normalizePhone } from "./store-helpers";
import { jsonGetActiveEvent, jsonMigrateLegacyStore } from "./events-json";
import type { ActiveStoreView } from "./store";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

let writeQueue: Promise<void> = Promise.resolve();

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

export async function jsonReadFullStore(): Promise<Store> {
  await ensureDataDir();
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    const parsed = jsonMigrateLegacyStore(JSON.parse(raw) as Store);
    jsonGetActiveEvent(parsed);
    return parsed;
  } catch {
    const fresh: Store = { events: [], participants: [], prizes: [], displays: {} };
    jsonGetActiveEvent(fresh);
    return fresh;
  }
}

async function jsonWriteFullStore(store: Store): Promise<void> {
  await ensureDataDir();
  writeQueue = writeQueue.then(async () => {
    const tmp = `${STORE_PATH}.${randomUUID()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(store, null, 2), "utf8");
    await fs.rename(tmp, STORE_PATH);
  });
  await writeQueue;
}

export async function jsonReadActiveStore(): Promise<ActiveStoreView> {
  const store = await jsonReadFullStore();
  const event = jsonGetActiveEvent(store);
  return {
    event,
    participants: store.participants.filter((p) => p.eventId === event.id),
    prizes: store.prizes.filter((p) => p.eventId === event.id),
    display: store.displays[event.id] ?? {
      eventId: event.id,
      phase: "idle",
      prizeId: null,
      winnerId: null,
      countdownEndsAt: null,
      updatedAt: new Date().toISOString(),
    },
  };
}

export async function jsonSaveDisplay(display: DisplayState): Promise<void> {
  const store = await jsonReadFullStore();
  store.displays[display.eventId] = display;
  await jsonWriteFullStore(store);
}

export async function jsonInsertParticipant(
  eventId: string,
  input: Omit<Participant, "id" | "createdAt" | "eventId">,
): Promise<{ participant?: Participant; duplicate?: boolean }> {
  const store = await jsonReadFullStore();
  const cpfNorm = normalizeCpf(input.cpf);
  const phoneNorm = normalizePhone(input.telefone);
  if (store.participants.some((p) => p.eventId === eventId && normalizeCpf(p.cpf) === cpfNorm)) {
    return { duplicate: true };
  }
  if (
    store.participants.some(
      (p) => p.eventId === eventId && normalizePhone(p.telefone) === phoneNorm,
    )
  ) {
    return { duplicate: true };
  }
  const participant: Participant = {
    ...input,
    eventId,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  };
  store.participants.push(participant);
  await jsonWriteFullStore(store);
  return { participant };
}

export async function jsonInsertPrize(
  eventId: string,
  nome: string,
  descricao: string | undefined,
  ordem: number,
): Promise<Prize> {
  const store = await jsonReadFullStore();
  const prize: Prize = { id: randomUUID(), eventId, nome, descricao, ordem };
  store.prizes.push(prize);
  await jsonWriteFullStore(store);
  return prize;
}

function jsonIdleDisplay(eventId: string): DisplayState {
  return {
    eventId,
    phase: "idle",
    prizeId: null,
    winnerId: null,
    countdownEndsAt: null,
    updatedAt: new Date().toISOString(),
  };
}

export async function jsonDeletePrize(
  eventId: string,
  id: string,
): Promise<{ ok: boolean; reason?: string }> {
  const store = await jsonReadFullStore();
  const prize = store.prizes.find((p) => p.id === id && p.eventId === eventId);
  if (!prize) return { ok: false, reason: "not_found" };
  const display = store.displays[eventId];
  const resetDisplay =
    display &&
    (display.prizeId === id ||
      (prize.winnerId && display.winnerId === prize.winnerId));
  store.prizes = store.prizes.filter((p) => !(p.id === id && p.eventId === eventId));
  if (resetDisplay) store.displays[eventId] = jsonIdleDisplay(eventId);
  await jsonWriteFullStore(store);
  return { ok: true };
}

export async function jsonDeleteParticipant(
  eventId: string,
  id: string,
): Promise<{ ok: boolean; reason?: string }> {
  const store = await jsonReadFullStore();
  const participant = store.participants.find((p) => p.id === id && p.eventId === eventId);
  if (!participant) return { ok: false, reason: "not_found" };
  for (const prize of store.prizes) {
    if (prize.eventId === eventId && prize.winnerId === id) {
      prize.winnerId = undefined;
      prize.drawnAt = undefined;
    }
  }
  const display = store.displays[eventId];
  if (display?.winnerId === id) {
    store.displays[eventId] = jsonIdleDisplay(eventId);
  }
  store.participants = store.participants.filter(
    (p) => !(p.id === id && p.eventId === eventId),
  );
  await jsonWriteFullStore(store);
  return { ok: true };
}

export async function jsonRemoveDuplicateParticipants(
  eventId: string,
): Promise<{ removed: number }> {
  const store = await jsonReadFullStore();
  const participants = store.participants.filter((p) => p.eventId === eventId);
  const prizes = store.prizes.filter((p) => p.eventId === eventId);
  const removeIds = new Set(duplicateParticipantIds(participants, prizes));
  if (removeIds.size === 0) return { removed: 0 };

  for (const prize of store.prizes) {
    if (prize.eventId === eventId && prize.winnerId && removeIds.has(prize.winnerId)) {
      prize.winnerId = undefined;
      prize.drawnAt = undefined;
    }
  }
  const display = store.displays[eventId];
  if (display?.winnerId && removeIds.has(display.winnerId)) {
    store.displays[eventId] = jsonIdleDisplay(eventId);
  }
  store.participants = store.participants.filter(
    (p) => !(p.eventId === eventId && removeIds.has(p.id)),
  );
  await jsonWriteFullStore(store);
  return { removed: removeIds.size };
}

export async function jsonDeleteAllParticipants(
  eventId: string,
): Promise<{ ok: boolean; deleted: number }> {
  const store = await jsonReadFullStore();
  const deleted = store.participants.filter((p) => p.eventId === eventId).length;
  for (const prize of store.prizes) {
    if (prize.eventId === eventId) {
      prize.winnerId = undefined;
      prize.drawnAt = undefined;
    }
  }
  store.participants = store.participants.filter((p) => p.eventId !== eventId);
  store.displays[eventId] = jsonIdleDisplay(eventId);
  await jsonWriteFullStore(store);
  return { ok: true, deleted };
}

export async function jsonCommitRaffleStart(
  prizeId: string,
  display: DisplayState,
  drawnAt: string,
  winnerId: string,
): Promise<void> {
  const store = await jsonReadFullStore();
  const prize = store.prizes.find((p) => p.id === prizeId);
  if (prize) {
    prize.winnerId = winnerId;
    prize.drawnAt = drawnAt;
  }
  store.displays[display.eventId] = display;
  await jsonWriteFullStore(store);
}

export async function jsonWriteFullStoreExport(store: Store): Promise<void> {
  await jsonWriteFullStore(store);
}