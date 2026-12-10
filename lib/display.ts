import type { PublicDisplayPayload, Store } from "./types";
import { eligibleParticipants, maskPhone, sortPrizes } from "./store";

export function countdownSecondsFromStore(store: Store, now = Date.now()): number {
  if (store.display.phase !== "countdown" || !store.display.countdownEndsAt) return 0;
  const end = new Date(store.display.countdownEndsAt).getTime();
  return Math.max(0, Math.ceil((end - now) / 1000));
}

/** Avança fase countdown → winner quando o tempo acaba (efeito colateral no store). */
export function syncDisplayPhase(store: Store, now = Date.now()): void {
  if (store.display.phase !== "countdown" || !store.display.countdownEndsAt) return;
  const end = new Date(store.display.countdownEndsAt).getTime();
  if (now >= end) {
    store.display.phase = "winner";
    store.display.updatedAt = new Date().toISOString();
  }
}

export function toPublicDisplay(store: Store, now = Date.now()): PublicDisplayPayload {
  syncDisplayPhase(store, now);

  const prize = store.display.prizeId
    ? store.prizes.find((p) => p.id === store.display.prizeId)
    : null;

  const winnerRaw = store.display.winnerId
    ? store.participants.find((p) => p.id === store.display.winnerId)
    : null;

  const nextUndrawn = sortPrizes(store.prizes).find((p) => !p.winnerId);

  const prizeForUi = prize
    ? { id: prize.id, nome: prize.nome, descricao: prize.descricao }
    : store.display.phase === "idle" && nextUndrawn
      ? { id: nextUndrawn.id, nome: nextUndrawn.nome, descricao: nextUndrawn.descricao }
      : null;

  return {
    phase: store.display.phase,
    countdownSeconds: countdownSecondsFromStore(store, now),
    prize: prizeForUi,
    winner: winnerRaw
      ? {
          id: winnerRaw.id,
          nome: winnerRaw.nome,
          setor: winnerRaw.setor,
          empresaFilial: winnerRaw.empresaFilial,
          telefoneMasked: maskPhone(winnerRaw.telefone),
        }
      : null,
    participantCount: store.participants.length,
    eligibleCount: eligibleParticipants(store).length,
  };
}