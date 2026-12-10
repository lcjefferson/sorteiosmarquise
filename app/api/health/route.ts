import { NextResponse } from "next/server";
import { getStorageMode, isPostgresStorage } from "@/lib/storage-mode";

export async function GET() {
  const mode = getStorageMode();

  if (isPostgresStorage()) {
    try {
      const { getSql } = await import("@/lib/db");
      await getSql()`select 1 as ok`;
    } catch {
      return NextResponse.json({ status: "error", storage: mode, db: "down" }, { status: 503 });
    }
    return NextResponse.json({ status: "ok", storage: mode, db: "up" });
  }

  const warnings: string[] = [];
  if (process.env.NODE_ENV === "production") {
    warnings.push(
      "DATABASE_URL não configurada: dados em arquivo local podem sumir no redeploy e impedir upload de imagens.",
    );
  }
  return NextResponse.json({ status: "ok", storage: mode, db: "n/a", warnings });
}