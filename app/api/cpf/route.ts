import { NextResponse } from "next/server";
import { readCpfApiSettings } from "@/lib/cpf-api-settings";
import { lookupCpf } from "@/lib/cpf-lookup";
import { isValidCpf } from "@/lib/store-helpers";

export const dynamic = "force-dynamic";

/**
 * Rota pública (usada pelos tablets). O limite é global e em memória, para
 * reduzir abuso de créditos e a varredura de CPFs.
 */
const MAX_PER_MINUTE = 30;
let recent: number[] = [];

function allowRequest(): boolean {
  const now = Date.now();
  recent = recent.filter((t) => now - t < 60_000);
  if (recent.length >= MAX_PER_MINUTE) return false;
  recent.push(now);
  return true;
}

export async function GET() {
  const { enabled, apiKey } = await readCpfApiSettings();
  return NextResponse.json({ enabled: enabled && Boolean(apiKey) });
}

/** POST para o CPF não aparecer em logs de acesso. Devolve apenas o nome. */
export async function POST(request: Request) {
  const { enabled, apiKey } = await readCpfApiSettings();
  if (!enabled || !apiKey) {
    return NextResponse.json({ error: "Consulta de CPF desativada" }, { status: 404 });
  }

  const body = (await request.json().catch(() => null)) as {
    cpf?: unknown;
    aceite?: unknown;
  } | null;
  if (body?.aceite !== true) {
    return NextResponse.json({ error: "Aceite os termos para buscar pelo CPF" }, { status: 400 });
  }
  const cpf = typeof body?.cpf === "string" ? body.cpf : "";
  if (!isValidCpf(cpf)) {
    return NextResponse.json({ error: "CPF inválido" }, { status: 400 });
  }
  if (!allowRequest()) {
    return NextResponse.json(
      { error: "Muitas consultas agora. Digite seu nome para continuar." },
      { status: 429 },
    );
  }

  const result = await lookupCpf(cpf, apiKey);
  if (result.ok) return NextResponse.json({ nome: result.nome });
  if (result.reason === "not_found") {
    return NextResponse.json(
      { error: "CPF não encontrado. Digite seu nome para continuar." },
      { status: 404 },
    );
  }
  return NextResponse.json(
    { error: "Consulta indisponível. Digite seu nome para continuar." },
    { status: 502 },
  );
}
