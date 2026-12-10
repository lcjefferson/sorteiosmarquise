export type DisplayPhase = "idle" | "countdown" | "winner";

export type ConfraEvent = {
  id: string;
  nome: string;
  subtitulo: string;
  ano: number;
  empresa: string;
  logoUrl: string;
  coverUrl: string;
  isActive: boolean;
  createdAt: string;
};

export type Participant = {
  id: string;
  eventId: string;
  nome: string;
  setor: string;
  empresaFilial: string;
  cpf: string;
  telefone: string;
  createdAt: string;
};

export type Prize = {
  id: string;
  eventId: string;
  nome: string;
  descricao?: string;
  ordem: number;
  drawnAt?: string;
  winnerId?: string;
};

export type DisplayState = {
  eventId: string;
  phase: DisplayPhase;
  prizeId: string | null;
  winnerId: string | null;
  countdownEndsAt: string | null;
  updatedAt: string;
};

export type Store = {
  events: ConfraEvent[];
  participants: Participant[];
  prizes: Prize[];
  displays: Record<string, DisplayState>;
};

export type PublicBranding = {
  id: string;
  nome: string;
  subtitulo: string;
  ano: number;
  empresa: string;
  logoUrl: string;
  coverUrl: string;
  tituloLinha: string;
};

export type PublicDisplayPayload = {
  phase: DisplayPhase;
  countdownSeconds: number;
  prize: { id: string; nome: string; descricao?: string } | null;
  winner: {
    id: string;
    nome: string;
    setor: string;
    empresaFilial: string;
    telefoneMasked: string;
  } | null;
  participantCount: number;
  eligibleCount: number;
  branding: PublicBranding;
};