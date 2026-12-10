import { NextResponse } from "next/server";
import { toPublicBranding } from "@/lib/branding";
import { getActiveEvent } from "@/lib/events";

export async function GET() {
  const event = await getActiveEvent();
  return NextResponse.json(toPublicBranding(event));
}