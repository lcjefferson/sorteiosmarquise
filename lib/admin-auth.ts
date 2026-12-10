import { cookies } from "next/headers";

export const ADMIN_COOKIE = "marquise_admin_session";

export function getAdminPin(): string {
  return process.env.ADMIN_PIN?.trim() || "2026";
}

export function getCountdownSeconds(): number {
  const n = Number(process.env.COUNTDOWN_SECONDS ?? "10");
  return Number.isFinite(n) && n >= 3 && n <= 60 ? Math.floor(n) : 10;
}

export function getWinnerDisplaySeconds(): number {
  const n = Number(process.env.WINNER_DISPLAY_SECONDS ?? "15");
  return Number.isFinite(n) && n >= 5 && n <= 120 ? Math.floor(n) : 15;
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  return token === hashPin(getAdminPin());
}

export function hashPin(pin: string): string {
  /* não é segurança bancária — evita só PIN em texto no cookie */
  let h = 0;
  for (let i = 0; i < pin.length; i++) h = (h * 31 + pin.charCodeAt(i)) >>> 0;
  return `mqs-${h.toString(16)}`;
}