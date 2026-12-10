import type { ConfraEvent } from "./types";

export const DEFAULT_LOGO_URL = "/logo-grupo-marquise.png";
export const DEFAULT_COVER_URL = "/capa-confra-2026.jpg";

export function buildDefaultEvent(partial?: Partial<ConfraEvent>): ConfraEvent {
  const year = partial?.ano ?? new Date().getFullYear();
  return {
    id: partial?.id ?? "",
    nome: partial?.nome ?? "Confra da Sede",
    subtitulo: partial?.subtitulo ?? "Sorteios",
    ano: year,
    empresa: partial?.empresa ?? "Grupo Marquise",
    logoUrl: partial?.logoUrl ?? DEFAULT_LOGO_URL,
    coverUrl: partial?.coverUrl ?? DEFAULT_COVER_URL,
    isActive: partial?.isActive ?? true,
    createdAt: partial?.createdAt ?? new Date().toISOString(),
  };
}