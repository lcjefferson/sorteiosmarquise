import { NextResponse } from "next/server";
import { ADMIN_COOKIE, getAdminPin, hashPin } from "@/lib/admin-auth";

export async function POST(request: Request) {
  const body = (await request.json()) as { pin?: string };
  const pin = body.pin?.trim() ?? "";
  if (pin !== getAdminPin()) {
    return NextResponse.json({ error: "PIN incorreto" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, hashPin(pin), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return response;
}