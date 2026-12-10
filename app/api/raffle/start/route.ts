import { NextResponse } from "next/server";
import { getCountdownSeconds, isAdminAuthenticated } from "@/lib/admin-auth";
import { loadActiveViewAndSync } from "@/lib/display-sync";
import { commitRaffleStart, pickRandomWinner } from "@/lib/store";

export async function POST(request: Request) {
  const admin = await isAdminAuthenticated();
  if (!admin) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const body = (await request.json()) as { prizeId?: string };
  const prizeId = body.prizeId;
  if (!prizeId) return NextResponse.json({ error: "prizeId obrigatório" }, { status: 400 });

  const view = await loadActiveViewAndSync();
  const prize = view.prizes.find((p) => p.id === prizeId);
  if (!prize) return NextResponse.json({ error: "Prêmio não encontrado" }, { status: 404 });
  if (prize.winnerId) {
    return NextResponse.json({ error: "Este prêmio já foi sorteado" }, { status: 400 });
  }

  if (view.display.phase === "countdown") {
    return NextResponse.json({ error: "Aguarde o sorteio em andamento no telão" }, { status: 409 });
  }
  if (view.display.phase === "winner") {
    return NextResponse.json(
      { error: 'Volte o telão para "aguardando" antes do próximo sorteio' },
      { status: 409 },
    );
  }

  const winner = pickRandomWinner(view);
  if (!winner) {
    return NextResponse.json(
      { error: "Não há participantes elegíveis (cadastre na entrada ou todos já ganharam)" },
      { status: 400 },
    );
  }

  const seconds = getCountdownSeconds();
  const endsAt = new Date(Date.now() + seconds * 1000).toISOString();
  const drawnAt = new Date().toISOString();

  const display = {
    eventId: view.event.id,
    phase: "countdown" as const,
    prizeId: prize.id,
    winnerId: winner.id,
    countdownEndsAt: endsAt,
    updatedAt: drawnAt,
  };

  await commitRaffleStart(prize.id, display, drawnAt, winner.id);

  return NextResponse.json({
    ok: true,
    countdownSeconds: seconds,
    winnerId: winner.id,
    winnerNome: winner.nome,
  });
}