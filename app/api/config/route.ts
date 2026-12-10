import { NextResponse } from "next/server";
import { getStorageMode } from "@/lib/store";

/** Modo de persistência (postgres na VPS ou arquivo local em dev). */
export async function GET() {
  return NextResponse.json({ storage: getStorageMode() });
}