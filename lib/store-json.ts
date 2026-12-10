import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { DisplayState, Participant, Prize, Store } from "./types";
import { normalizePhone } from "./store-helpers";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

const defaultDisplay = (): DisplayState => ({
  phase: "idle",
  prizeId: null,
  winnerId: null,
  countdownEndsAt: null,
  updatedAt: new Date().toISOString(),
});

const defaultStore = (): Store => ({
  participants: [],
  prizes: [],
  display: defaultDisplay(),
});

let writeQueue: Promise<void> = Promise.resolve();

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

export async function jsonReadStore(): Promise<Store> {
  await ensureDataDir();
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Store;
    if (!parsed.display) parsed.display = defaultDisplay();
    return parsed;
  } catch {
    return defaultStore();
  }
}

export async function jsonWriteStore(store: Store): Promise<void> {
  await ensureDataDir();
  writeQueue = writeQueue.then(async () => {
    const tmp = `${STORE_PATH}.${randomUUID()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(store, null, 2), "utf8");
    await fs.rename(tmp, STORE_PATH);
  });
  await writeQueue;
}

export async function jsonSaveDisplay(display: DisplayState): Promise<void> {
  const store = await jsonReadStore();
  store.display = display;
  await jsonWriteStore(store);
}

export async function jsonInsertParticipant(
  input: Omit<Participant, "id" | "createdAt">,
): Promise<{ participant?: Participant; duplicate?: boolean }> {
  const store = await jsonReadStore();
  const phoneNorm = normalizePhone(input.telefone);
  if (store.participants.some((p) => normalizePhone(p.telefone) === phoneNorm)) {
    return { duplicate: true };
  }
  const participant: Participant = {
    ...input,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  };
  store.participants.push(participant);
  await jsonWriteStore(store);
  return { participant };
}

export async function jsonInsertPrize(
  nome: string,
  descricao: string | undefined,
  ordem: number,
): Promise<Prize> {
  const store = await jsonReadStore();
  const prize: Prize = {
    id: randomUUID(),
    nome,
    descricao,
    ordem,
  };
  store.prizes.push(prize);
  await jsonWriteStore(store);
  return prize;
}

export async function jsonDeletePrize(id: string): Promise<{ ok: boolean; reason?: string }> {
  const store = await jsonReadStore();
  const prize = store.prizes.find((p) => p.id === id);
  if (!prize) return { ok: false, reason: "not_found" };
  if (prize.winnerId) return { ok: false, reason: "drawn" };
  store.prizes = store.prizes.filter((p) => p.id !== id);
  await jsonWriteStore(store);
  return { ok: true };
}

export async function jsonCommitRaffleStart(
  prizeId: string,
  display: DisplayState,
  drawnAt: string,
  winnerId: string,
): Promise<void> {
  const store = await jsonReadStore();
  const prize = store.prizes.find((p) => p.id === prizeId);
  if (prize) {
    prize.winnerId = winnerId;
    prize.drawnAt = drawnAt;
  }
  store.display = display;
  await jsonWriteStore(store);
}