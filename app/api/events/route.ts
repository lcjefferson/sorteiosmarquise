import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { createEvent, listEvents } from "@/lib/events";

export async function GET() {
  const admin = await isAdminAuthenticated();
  if (!admin) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const events = await listEvents();
  return NextResponse.json({ events });
}

export async function POST(request: Request) {
  const admin = await isAdminAuthenticated();
  if (!admin) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const body = (await request.json()) as {
    nome?: string;
    subtitulo?: string;
    ano?: number;
    empresa?: string;
  };

  const nome = body.nome?.trim();
  if (!nome) return NextResponse.json({ error: "Nome da confra é obrigatório" }, { status: 400 });

  const event = await createEvent({
    nome,
    subtitulo: body.subtitulo?.trim() || "Sorteios",
    ano: typeof body.ano === "number" ? body.ano : new Date().getFullYear(),
    empresa: body.empresa?.trim() || "Grupo Marquise",
  });

  return NextResponse.json({ event });
}