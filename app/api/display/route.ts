import { NextResponse } from "next/server";
import { loadPublicDisplay } from "@/lib/display-sync";

export async function GET() {
  const display = await loadPublicDisplay();
  return NextResponse.json(display);
}