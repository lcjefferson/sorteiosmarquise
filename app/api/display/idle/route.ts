import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { saveDisplay } from "@/lib/store";

export async function POST() {
  const admin = await isAdminAuthenticated();
  if (!admin) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  await saveDisplay({
    phase: "idle",
    prizeId: null,
    winnerId: null,
    countdownEndsAt: null,
    updatedAt: new Date().toISOString(),
  });
  return NextResponse.json({ ok: true });
}