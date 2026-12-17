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

function participantGroupsBy(
  participants: Participant[],
  keyFn: (p: Participant) => string,
): Participant[][] {
  const map = new Map<string, Participant[]>();
  for (const p of participants) {
    const key = keyFn(p);
    if (!key) continue;
    const list = map.get(key);
    if (list) list.push(p);
    else map.set(key, [p]);
  }
  return [...map.values()].filter((g) => g.length > 1);
}

/** IDs a remover: mantém o cadastro mais antigo ou quem já ganhou prêmio. */
export function duplicateParticipantIds(
  participants: Participant[],
  prizes: Prize[],
): string[] {
  const winnerIds = new Set(
    prizes.filter((p) => p.winnerId).map((p) => p.winnerId as string),
  );
  const toRemove = new Set<string>();

  const pickKeeper = (group: Participant[]): Participant => {
    const sorted = [...group].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
    return sorted.find((p) => winnerIds.has(p.id)) ?? sorted[0];
  };

  for (const group of participantGroupsBy(participants, (p) => normalizeCpf(p.cpf))) {
    if (normalizeCpf(group[0].cpf).length !== 11) continue;
    const keeper = pickKeeper(group);
    for (const p of group) {
      if (p.id !== keeper.id) toRemove.add(p.id);
    }
  }

  for (const group of participantGroupsBy(participants, (p) => normalizePhone(p.telefone))) {
    if (normalizePhone(group[0].telefone).length < 10) continue;
    const keeper = pickKeeper(group);
    for (const p of group) {
      if (p.id !== keeper.id) toRemove.add(p.id);
    }
  }

  return [...toRemove];
}

/** Quem já ganhou + qualquer outro cadastro com o mesmo CPF ou telefone. */
function participantIdsBlockedByPriorWins(view: ActiveStoreView): Set<string> {
  const blocked = new Set<string>();
  const winnerIds = view.prizes
    .filter((p) => p.winnerId)
    .map((p) => p.winnerId as string);

  for (const wId of winnerIds) {
    const winner = view.participants.find((p) => p.id === wId);
    if (!winner) {
      blocked.add(wId);
      continue;
    }
    const cpf = normalizeCpf(winner.cpf);
    const phone = normalizePhone(winner.telefone);
    for (const p of view.participants) {
      if (cpf.length === 11 && normalizeCpf(p.cpf) === cpf) blocked.add(p.id);
      if (phone.length >= 10 && normalizePhone(p.telefone) === phone) blocked.add(p.id);
    }
  }
  return blocked;
}

/** Elegíveis ao sorteio: sem vitória prévia (por pessoa), uma chance por CPF/telefone. */
export function eligibleParticipants(view: ActiveStoreView): Participant[] {
  const blocked = participantIdsBlockedByPriorWins(view);
  const sorted = [...view.participants]
    .filter((p) => !blocked.has(p.id))
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const seenCpf = new Set<string>();
  const seenPhone = new Set<string>();
  const pool: Participant[] = [];

  for (const p of sorted) {
    const cpf = normalizeCpf(p.cpf);
    const phone = normalizePhone(p.telefone);
    if (cpf.length === 11 && seenCpf.has(cpf)) continue;
    if (phone.length >= 10 && seenPhone.has(phone)) continue;
    if (cpf.length === 11) seenCpf.add(cpf);
    if (phone.length >= 10) seenPhone.add(phone);
    pool.push(p);
  }
  return pool;
}

function unbiasedRandomIndex(length: number): number {
  if (length <= 1) return 0;
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.getRandomValues) {
    return Math.floor(Math.random() * length);
  }
  const max = 0x1_0000_0000;
  const limit = max - (max % length);
  const buf = new Uint32Array(1);
  let n = 0;
  do {
    cryptoObj.getRandomValues(buf);
    n = buf[0] ?? 0;
  } while (n >= limit);
  return n % length;
}

export function sortPrizes(prizes: Prize[]): Prize[] {
  return [...prizes].sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome));
}

/** Escolha uniforme entre elegíveis — sem favorecer cadastro mais antigo ou duplicado. */
export function pickRandomWinner(view: ActiveStoreView): Participant | null {
  const pool = eligibleParticipants(view);
  if (pool.length === 0) return null;
  return pool[unbiasedRandomIndex(pool.length)] ?? null;
}