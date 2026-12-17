import type { ConfraEvent, DisplayState, Participant, Prize } from "./types";
import { getStorageMode, isPostgresStorage } from "./storage-mode";
import {
  jsonCommitRaffleStart,
  jsonDeleteAllParticipants,
  jsonDeleteParticipant,
  jsonDeletePrize,
  jsonInsertParticipant,
  jsonInsertPrize,
  jsonReadActiveStore,
  jsonRemoveDuplicateParticipants,
  jsonSaveDisplay,
} from "./store-json";
import {
  pgCommitRaffleStart,
  pgDeleteAllParticipants,
  pgDeleteParticipant,
  pgDeletePrize,
  pgInsertParticipant,
  pgInsertPrize,
  pgReadActiveStore,
  pgRemoveDuplicateParticipants,
  pgSaveDisplay,
} from "./store-pg";
import { ensureDbReady } from "./ensure-db";
import { duplicateParticipantIds } from "./store-helpers";

export type ActiveStoreView = {
  event: ConfraEvent;
  participants: Participant[];
  prizes: Prize[];
  display: DisplayState;
};

export {
  normalizePhone,
  normalizeCpf,
  isValidCpf,
  formatCpf,
  maskCpf,
  maskPhone,
  eligibleParticipants,
  sortPrizes,
  pickRandomWinner,
  duplicateParticipantIds,
} from "./store-helpers";

export { getStorageMode };

async function withDb<T>(fn: () => Promise<T>): Promise<T> {
  if (isPostgresStorage()) await ensureDbReady();
  return fn();
}

export async function readActiveStore(): Promise<ActiveStoreView> {
  return withDb(() => (isPostgresStorage() ? pgReadActiveStore() : jsonReadActiveStore()));
}

export async function saveDisplay(display: DisplayState): Promise<void> {
  return withDb(() =>
    isPostgresStorage() ? pgSaveDisplay(display) : jsonSaveDisplay(display),
  );
}

export async function insertParticipant(
  input: Omit<Participant, "id" | "createdAt" | "eventId">,
): Promise<{ participant?: Participant; duplicate?: boolean; noEvent?: boolean }> {
  return withDb(async () => {
    const view = isPostgresStorage() ? await pgReadActiveStore() : await jsonReadActiveStore();
    if (!view.event?.id) return { noEvent: true };
    const insert = isPostgresStorage() ? pgInsertParticipant : jsonInsertParticipant;
    return insert(view.event.id, input);
  });
}

export async function insertPrize(
  nome: string,
  descricao: string | undefined,
  ordem: number,
): Promise<Prize> {
  return withDb(async () => {
    const view = isPostgresStorage() ? await pgReadActiveStore() : await jsonReadActiveStore();
    const ins = isPostgresStorage() ? pgInsertPrize : jsonInsertPrize;
    return ins(view.event.id, nome, descricao, ordem);
  });
}

export async function deletePrize(id: string): Promise<{ ok: boolean; reason?: string }> {
  return withDb(async () => {
    const view = isPostgresStorage() ? await pgReadActiveStore() : await jsonReadActiveStore();
    const del = isPostgresStorage() ? pgDeletePrize : jsonDeletePrize;
    return del(view.event.id, id);
  });
}

export async function deleteParticipant(id: string): Promise<{ ok: boolean; reason?: string }> {
  return withDb(async () => {
    const view = isPostgresStorage() ? await pgReadActiveStore() : await jsonReadActiveStore();
    const del = isPostgresStorage() ? pgDeleteParticipant : jsonDeleteParticipant;
    return del(view.event.id, id);
  });
}

export async function deleteAllParticipants(): Promise<{ ok: boolean; deleted: number }> {
  return withDb(async () => {
    const view = isPostgresStorage() ? await pgReadActiveStore() : await jsonReadActiveStore();
    const del = isPostgresStorage() ? pgDeleteAllParticipants : jsonDeleteAllParticipants;
    return del(view.event.id);
  });
}

export async function countDuplicateParticipants(): Promise<number> {
  const view = await readActiveStore();
  return duplicateParticipantIds(view.participants, view.prizes).length;
}

export async function removeDuplicateParticipants(): Promise<{ removed: number }> {
  return withDb(async () => {
    const view = isPostgresStorage() ? await pgReadActiveStore() : await jsonReadActiveStore();
    const run = isPostgresStorage()
      ? pgRemoveDuplicateParticipants
      : jsonRemoveDuplicateParticipants;
    return run(view.event.id);
  });
}

export async function commitRaffleStart(
  prizeId: string,
  display: DisplayState,
  drawnAt: string,
  winnerId: string,
): Promise<void> {
  return withDb(() =>
    isPostgresStorage()
      ? pgCommitRaffleStart(prizeId, display, drawnAt, winnerId)
      : jsonCommitRaffleStart(prizeId, display, drawnAt, winnerId),
  );
}