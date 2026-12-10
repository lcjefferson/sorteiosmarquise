import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { readActiveStore, saveDisplay } from "@/lib/store";

export async function POST() {
  const admin = await isAdminAuthenticated();
  if (!admin) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const view = await readActiveStore();
  await saveDisplay({
    eventId: view.event.id,
    phase: "idle",
    prizeId: null,
    winnerId: null,
    countdownEndsAt: null,
    updatedAt: new Date().toISOString(),
  });
  return NextResponse.json({ ok: true });
}