import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  readCpfApiSettings,
  saveCpfApiSettings,
  type CpfApiSettings,
} from "@/lib/cpf-api-settings";

/** A chave nunca volta para o navegador, só os 4 últimos caracteres. */
function publicView({ enabled, apiKey }: CpfApiSettings) {
  return { enabled, hasKey: Boolean(apiKey), keyHint: apiKey ? apiKey.slice(-4) : "" };
}

export async function GET() {
  const admin = await isAdminAuthenticated();
  if (!admin) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  return NextResponse.json(publicView(await readCpfApiSettings()));
}

export async function PUT(request: Request) {
  const admin = await isAdminAuthenticated();
  if (!admin) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    enabled?: unknown;
    apiKey?: unknown;
    removeKey?: unknown;
  } | null;
  if (!body) return NextResponse.json({ error: "JSON inválido" }, { status: 400 });

  const current = await readCpfApiSettings();
  const newKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
  if (newKey && !/^[\x21-\x7e]{1,200}$/.test(newKey)) {
    return NextResponse.json({ error: "Chave inválida" }, { status: 400 });
  }

  const apiKey = body.removeKey === true ? "" : newKey || current.apiKey;
  const enabled = body.removeKey === true ? false : body.enabled === true;
  if (enabled && !apiKey) {
    return NextResponse.json({ error: "Informe a chave da API para ativar" }, { status: 400 });
  }

  const next = { enabled, apiKey };
  await saveCpfApiSettings(next);
  return NextResponse.json(publicView(next));
}
