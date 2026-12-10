import { NextResponse } from "next/server";
import { getStorageMode, usePostgresStorage } from "@/lib/storage-mode";

export async function GET() {
  const mode = getStorageMode();

  if (usePostgresStorage()) {
    try {
      const { getSql } = await import("@/lib/db");
      await getSql()`select 1 as ok`;
    } catch {
      return NextResponse.json({ status: "error", storage: mode, db: "down" }, { status: 503 });
    }
    return NextResponse.json({ status: "ok", storage: mode, db: "up" });
  }

  return NextResponse.json({ status: "ok", storage: mode, db: "n/a" });
}