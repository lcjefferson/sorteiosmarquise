import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  formatCpf,
  insertParticipant,
  isValidCpf,
  normalizePhone,
  readActiveStore,
} from "@/lib/store";

export async function GET() {
  const admin = await isAdminAuthenticated();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const view = await readActiveStore();
  return NextResponse.json({
    participants: [...view.participants].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    ),
    total: view.participants.length,
    eventId: view.event.id,
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const data = body as Record<string, string>;
  const nome = data.nome?.trim();
  const setor = data.setor?.trim();
  const empresaFilial = data.empresaFilial?.trim();
  const cpf = data.cpf?.trim();
  const telefone = data.telefone?.trim();

  if (!nome || !setor || !empresaFilial || !cpf || !telefone) {
    return NextResponse.json({ error: "Preencha todos os campos" }, { status: 400 });
  }

  if (!isValidCpf(cpf)) {
    return NextResponse.json({ error: "CPF inválido" }, { status: 400 });
  }

  const phoneNorm = normalizePhone(telefone);
  if (phoneNorm.length < 10) {
    return NextResponse.json({ error: "Telefone inválido" }, { status: 400 });
  }

  const cpfFormatted = formatCpf(cpf);

  const result = await insertParticipant({
    nome,
    setor,
    empresaFilial,
    cpf: cpfFormatted,
    telefone,
  });
  if (result.noEvent) {
    return NextResponse.json({ error: "Nenhuma confra ativa no sistema" }, { status: 503 });
  }
  if (result.duplicate) {
    return NextResponse.json(
      {
        error:
          "Este CPF já está cadastrado nesta confra. Cada pessoa só pode se cadastrar uma vez.",
      },
      { status: 409 },
    );
  }

  const participant = result.participant!;
  return NextResponse.json({ ok: true, participant: { id: participant.id, nome: participant.nome } });
}