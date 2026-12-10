import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { updateEvent } from "@/lib/events";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await isAdminAuthenticated();
  if (!admin) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { id } = await context.params;
  const body = (await request.json()) as {
    nome?: string;
    subtitulo?: string;
    ano?: number;
    empresa?: string;
    logoUrl?: string;
    coverUrl?: string;
  };

  const event = await updateEvent(id, {
    nome: body.nome?.trim(),
    subtitulo: body.subtitulo?.trim(),
    ano: body.ano,
    empresa: body.empresa?.trim(),
    logoUrl: body.logoUrl,
    coverUrl: body.coverUrl,
  });

  if (!event) return NextResponse.json({ error: "Confra não encontrada" }, { status: 404 });
  return NextResponse.json({ event });
}