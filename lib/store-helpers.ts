import type { Participant, Prize } from "./types";
import type { ActiveStoreView } from "./store";

export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

/** Máscara brasileira: (DD) 99999-9999 ou (DD) 3456-7890 */
export function formatPhoneInput(value: string): string {
  const digits = normalizePhone(value).slice(0, 11);
  if (digits.length === 0) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function normalizeCpf(cpf: string): string {
  return cpf.replace(/\D/g, "");
}

/** Validação dos dígitos verificadores do CPF (11 números). */
export function isValidCpf(cpf: string): boolean {
  const digits = normalizeCpf(cpf);
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  const calcDigit = (slice: string, factor: number) => {
    let sum = 0;
    for (let i = 0; i < slice.length; i++) {
      sum += Number(slice[i]) * (factor - i);
    }
    const mod = (sum * 10) % 11;
    return mod === 10 ? 0 : mod;
  };

  const d1 = calcDigit(digits.slice(0, 9), 10);
  const d2 = calcDigit(digits.slice(0, 10), 11);
  return d1 === Number(digits[9]) && d2 === Number(digits[10]);
}

export function formatCpf(cpf: string): string {
  const d = normalizeCpf(cpf);
  if (d.length !== 11) return cpf.trim();
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function maskCpf(cpf: string): string {
  const d = normalizeCpf(cpf);
  if (d.length !== 11) return "***";
  return `***.***.***-${d.slice(-2)}`;
}

export function maskPhone(phone: string): string {
  const digits = normalizePhone(phone);
  if (digits.length < 4) return "****";
  const tail = digits.slice(-4);
  return `(**) *****-${tail}`;
}

export function eligibleParticipants(view: ActiveStoreView): Participant[] {
  const winnerIds = new Set(
    view.prizes.filter((p) => p.winnerId).map((p) => p.winnerId as string),
  );
  return view.participants.filter((p) => !winnerIds.has(p.id));
}

export function sortPrizes(prizes: Prize[]): Prize[] {
  return [...prizes].sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome));
}

export function pickRandomWinner(view: ActiveStoreView): Participant | null {
  const pool = eligibleParticipants(view);
  if (pool.length === 0) return null;
  const index = Math.floor(Math.random() * pool.length);
  return pool[index] ?? null;
}