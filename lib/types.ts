export type DisplayPhase = "idle" | "countdown" | "winner";

export type Participant = {
  id: string;
  nome: string;
  setor: string;
  empresaFilial: string;
  telefone: string;
  createdAt: string;
};

export type Prize = {
  id: string;
  nome: string;
  descricao?: string;
  ordem: number;
  /** já sorteado */
  drawnAt?: string;
  winnerId?: string;
};

export type DisplayState = {
  phase: DisplayPhase;
  prizeId: string | null;
  winnerId: string | null;
  countdownEndsAt: string | null;
  updatedAt: string;
};

export type Store = {
  participants: Participant[];
  prizes: Prize[];
  display: DisplayState;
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
};