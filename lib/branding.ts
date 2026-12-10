import type { ConfraEvent, PublicBranding } from "./types";

export function toPublicBranding(event: ConfraEvent): PublicBranding {
  return {
    id: event.id,
    nome: event.nome,
    subtitulo: event.subtitulo,
    ano: event.ano,
    empresa: event.empresa,
    logoUrl: event.logoUrl,
    coverUrl: event.coverUrl,
    tituloLinha: `${event.nome} ${event.ano}`,
  };
}