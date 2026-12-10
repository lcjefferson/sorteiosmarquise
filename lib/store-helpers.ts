import type { Participant, Prize, Store } from "./types";

export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function maskPhone(phone: string): string {
  const digits = normalizePhone(phone);
  if (digits.length < 4) return "****";
  const tail = digits.slice(-4);
  return `(**) *****-${tail}`;
}

export function eligibleParticipants(store: Store): Participant[] {
  const winnerIds = new Set(
    store.prizes.filter((p) => p.winnerId).map((p) => p.winnerId as string),
  );
  return store.participants.filter((p) => !winnerIds.has(p.id));
}

export function sortPrizes(prizes: Prize[]): Prize[] {
  return [...prizes].sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome));
}

export function pickRandomWinner(store: Store): Participant | null {
  const pool = eligibleParticipants(store);
  if (pool.length === 0) return null;
  const index = Math.floor(Math.random() * pool.length);
  return pool[index] ?? null;
}