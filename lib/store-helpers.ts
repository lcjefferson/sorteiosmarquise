import type { Participant, Prize } from "./types";
import type { ActiveStoreView } from "./store";

export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function maskPhone(phone: string): string {
  const digits = normalizePhone(phone);
  if (digits.length < 4) return "****";
  const tail = digits.slice(-4);
  return `(**) *****-${tail}`;
}

export function eligibleParticipants(view: ActiveStoreView): Participant[] {
  const winnerIds = new Set(
    view.prizes.filter((p) => p.winnerId).map((p) => p.winnerId as string),
  );
  return view.participants.filter((p) => !winnerIds.has(p.id));
}

export function sortPrizes(prizes: Prize[]): Prize[] {
  return [...prizes].sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome));
}

export function pickRandomWinner(view: ActiveStoreView): Participant | null {
  const pool = eligibleParticipants(view);
  if (pool.length === 0) return null;
  const index = Math.floor(Math.random() * pool.length);
  return pool[index] ?? null;
}