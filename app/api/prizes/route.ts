import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { deletePrize, insertPrize, readStore, sortPrizes } from "@/lib/store";

export async function GET() {
  const admin = await isAdminAuthenticated();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const store = await readStore();
  return NextResponse.json({ prizes: sortPrizes(store.prizes) });
}

export async function POST(request: Request) {
  const admin = await isAdminAuthenticated();
  if (!admin) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const body = (await request.json()) as { nome?: string; descricao?: string; ordem?: number };
  const nome = body.nome?.trim();
  if (!nome) return NextResponse.json({ error: "Nome do prêmio é obrigatório" }, { status: 400 });

  const store = await readStore();
  const maxOrdem = store.prizes.reduce((m, p) => Math.max(m, p.ordem), 0);
  const ordem = typeof body.ordem === "number" ? body.ordem : maxOrdem + 1;
  const prize = await insertPrize(nome, body.descricao?.trim() || undefined, ordem);
  return NextResponse.json({ prize });
}

export async function DELETE(request: Request) {
  const admin = await isAdminAuthenticated();
  if (!admin) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id obrigatório" }, { status: 400 });

  const result = await deletePrize(id);
  if (!result.ok) {
    if (result.reason === "not_found") {
      return NextResponse.json({ error: "Prêmio não encontrado" }, { status: 404 });
    }
    return NextResponse.json({ error: "Não é possível excluir prêmio já sorteado" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}