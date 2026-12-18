import { normalizeCpf } from "./store-helpers";

/** Documentação: https://www.apicpf.com/docs */
const API_URL = "https://apicpf.com/api/consulta";

export type CpfLookupResult =
  | { ok: true; nome: string }
  | { ok: false; reason: "not_found" | "unavailable" };

/** Evita pagar duas vezes (ao preencher e ao confirmar) pela mesma consulta. */
const CACHE_MS = 60 * 60 * 1000;
const cache = new Map<string, { nome: string; expires: number }>();

export async function lookupCpf(cpf: string, apiKey: string): Promise<CpfLookupResult> {
  const cacheKey = `${apiKey}:${normalizeCpf(cpf)}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.expires > Date.now()) return { ok: true, nome: hit.nome };

  try {
    const res = await fetch(`${API_URL}?cpf=${normalizeCpf(cpf)}`, {
      headers: { "X-API-KEY": apiKey },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 404) return { ok: false, reason: "not_found" };

    const body = (await res.json().catch(() => null)) as {
      message?: string;
      data?: { nome?: string };
    } | null;
    const nome = body?.data?.nome?.trim();
    if (res.ok && nome) {
      cache.set(cacheKey, { nome, expires: Date.now() + CACHE_MS });
      return { ok: true, nome };
    }

    // Sem CPF nem chave no log.
    console.warn(`[cpf-api] falha ${res.status}: ${body?.message ?? "resposta inesperada"}`);
  } catch (err) {
    console.warn(`[cpf-api] sem resposta: ${(err as Error).name}`);
  }
  return { ok: false, reason: "unavailable" };
}
