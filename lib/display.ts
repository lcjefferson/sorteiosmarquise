import type { PublicDisplayPayload } from "./types";
import { toPublicBranding } from "./branding";
import { getWinnerDisplaySeconds } from "./admin-auth";
import { eligibleParticipants, maskPhone, sortPrizes } from "./store";
import type { ActiveStoreView } from "./store";

export function countdownSecondsFromView(view: ActiveStoreView, now = Date.now()): number {
  if (view.display.phase !== "countdown" || !view.display.countdownEndsAt) return 0;
  const end = new Date(view.display.countdownEndsAt).getTime();
  return Math.max(0, Math.ceil((end - now) / 1000));
}

export function syncDisplayPhase(view: ActiveStoreView, now = Date.now()): void {
  const d = view.display;

  if (d.phase === "countdown" && d.countdownEndsAt) {
    const end = new Date(d.countdownEndsAt).getTime();
    if (now >= end) {
      d.phase = "winner";
      d.updatedAt = new Date(now).toISOString();
    }
    return;
  }

  if (d.phase === "winner" && d.updatedAt) {
    const showUntil = new Date(d.updatedAt).getTime() + getWinnerDisplaySeconds() * 1000;
    if (now >= showUntil) {
      d.phase = "idle";
      d.prizeId = null;
      d.winnerId = null;
      d.countdownEndsAt = null;
      d.updatedAt = new Date(now).toISOString();
    }
  }
}

export function toPublicDisplay(view: ActiveStoreView, now = Date.now()): PublicDisplayPayload {
  syncDisplayPhase(view, now);

  const prize = view.display.prizeId
    ? view.prizes.find((p) => p.id === view.display.prizeId)
    : null;

  const winnerRaw = view.display.winnerId
    ? view.participants.find((p) => p.id === view.display.winnerId)
    : null;

  const nextUndrawn = sortPrizes(view.prizes).find((p) => !p.winnerId);

  const prizeForUi = prize
    ? { id: prize.id, nome: prize.nome, descricao: prize.descricao }
    : view.display.phase === "idle" && nextUndrawn
      ? { id: nextUndrawn.id, nome: nextUndrawn.nome, descricao: nextUndrawn.descricao }
      : null;

  return {
    phase: view.display.phase,
    countdownSeconds: countdownSecondsFromView(view, now),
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
    participantCount: view.participants.length,
    eligibleCount: eligibleParticipants(view).length,
    branding: toPublicBranding(view.event),
  };
}