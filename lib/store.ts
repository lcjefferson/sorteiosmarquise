import type { DisplayState, Participant, Prize, Store } from "./types";
import { getStorageMode, usePostgresStorage } from "./storage-mode";
import {
  jsonCommitRaffleStart,
  jsonDeletePrize,
  jsonInsertParticipant,
  jsonInsertPrize,
  jsonReadStore,
  jsonSaveDisplay,
  jsonWriteStore,
} from "./store-json";
import {
  pgCommitRaffleStart,
  pgDeletePrize,
  pgInsertParticipant,
  pgInsertPrize,
  pgReadStore,
  pgSaveDisplay,
} from "./store-pg";
import { ensureDbReady } from "./ensure-db";

export {
  normalizePhone,
  maskPhone,
  eligibleParticipants,
  sortPrizes,
  pickRandomWinner,
} from "./store-helpers";

export { getStorageMode };

async function withDb<T>(fn: () => Promise<T>): Promise<T> {
  if (usePostgresStorage()) await ensureDbReady();
  return fn();
}

export async function readStore(): Promise<Store> {
  return withDb(() => (usePostgresStorage() ? pgReadStore() : jsonReadStore()));
}

export async function writeStore(store: Store): Promise<void> {
  if (usePostgresStorage()) {
    await ensureDbReady();
    await pgSaveDisplay(store.display);
    return;
  }
  await jsonWriteStore(store);
}

export async function saveDisplay(display: DisplayState): Promise<void> {
  return withDb(() =>
    usePostgresStorage() ? pgSaveDisplay(display) : jsonSaveDisplay(display),
  );
}

export async function insertParticipant(
  input: Omit<Participant, "id" | "createdAt">,
): Promise<{ participant?: Participant; duplicate?: boolean }> {
  return withDb(() =>
    usePostgresStorage()
      ? pgInsertParticipant(input)
      : jsonInsertParticipant(input),
  );
}

export async function insertPrize(
  nome: string,
  descricao: string | undefined,
  ordem: number,
): Promise<Prize> {
  return withDb(() =>
    usePostgresStorage()
      ? pgInsertPrize(nome, descricao, ordem)
      : jsonInsertPrize(nome, descricao, ordem),
  );
}

export async function deletePrize(id: string): Promise<{ ok: boolean; reason?: string }> {
  return withDb(() =>
    usePostgresStorage() ? pgDeletePrize(id) : jsonDeletePrize(id),
  );
}

export async function commitRaffleStart(
  prizeId: string,
  display: DisplayState,
  drawnAt: string,
  winnerId: string,
): Promise<void> {
  return withDb(() =>
    usePostgresStorage()
      ? pgCommitRaffleStart(prizeId, display, drawnAt, winnerId)
      : jsonCommitRaffleStart(prizeId, display, drawnAt, winnerId),
  );
}