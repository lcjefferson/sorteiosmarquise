import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { readCpfApiSettings } from "@/lib/cpf-api-settings";
import { lookupCpf } from "@/lib/cpf-lookup";
import {
  countDuplicateParticipants,
  deleteAllParticipants,
  deleteParticipant,
  formatCpf,
  insertParticipant,
  isValidCpf,
  normalizePhone,
  readActiveStore,
  removeDuplicateParticipants,
} from "@/lib/store";

export async function GET(request: Request) {
  const admin = await isAdminAuthenticated();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const duplicatesPreview =
    searchParams.get("duplicates") === "preview" || searchParams.get("duplicates") === "1";
  if (duplicatesPreview) {
    const count = await countDuplicateParticipants();
    return NextResponse.json({ count });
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

  if ((body as { aceite?: unknown } | null)?.aceite !== true) {
    return NextResponse.json({ error: "Aceite os termos para se cadastrar" }, { status: 400 });
  }

  const data = body as Record<string, string>;
  let nome = data.nome?.trim();
  const setor = data.setor?.trim();
  const empresaFilial = data.empresaFilial?.trim();
  const cpf = data.cpf?.trim();
  const telefone = data.telefone?.trim();

  if (!setor || !empresaFilial || !cpf || !telefone) {
    return NextResponse.json({ error: "Preencha todos os campos" }, { status: 400 });
  }

  if (!isValidCpf(cpf)) {
    return NextResponse.json({ error: "CPF inválido" }, { status: 400 });
  }

  const phoneNorm = normalizePhone(telefone);
  if (phoneNorm.length < 10) {
    return NextResponse.json({ error: "Telefone inválido" }, { status: 400 });
  }

  // Com a consulta ativa, vale o nome do CPF. O digitado só é usado se a API não devolver um nome.
  const { enabled, apiKey } = await readCpfApiSettings();
  if (enabled && apiKey) {
    const found = await lookupCpf(cpf, apiKey);
    if (found.ok) nome = found.nome;
  }
  if (!nome) {
    return NextResponse.json({ error: "Preencha todos os campos" }, { status: 400 });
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

export async function DELETE(request: Request) {
  const admin = await isAdminAuthenticated();
  if (!admin) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const clearAll = searchParams.get("all") === "true" || searchParams.get("all") === "1";
  if (clearAll) {
    const result = await deleteAllParticipants();
    return NextResponse.json({ ok: true, deleted: result.deleted });
  }

  const clearDuplicates =
    searchParams.get("duplicates") === "true" || searchParams.get("duplicates") === "1";
  if (clearDuplicates) {
    const result = await removeDuplicateParticipants();
    return NextResponse.json({ ok: true, removed: result.removed });
  }

  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id obrigatório" }, { status: 400 });

  const result = await deleteParticipant(id);
  if (!result.ok) {
    if (result.reason === "not_found") {
      return NextResponse.json({ error: "Participante não encontrado" }, { status: 404 });
    }
    return NextResponse.json({ error: "Não foi possível excluir" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}