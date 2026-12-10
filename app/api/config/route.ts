import { NextResponse } from "next/server";
import { getStorageMode, isPostgresStorage } from "@/lib/storage-mode";

/** Modo de persistência (postgres na VPS ou arquivo local em dev). */
export async function GET() {
  const storage = getStorageMode();
  const warnings: string[] = [];

  if (process.env.NODE_ENV === "production" && !isPostgresStorage()) {
    warnings.push(
      "Produção sem DATABASE_URL: cadastros, confras e imagens podem sumir a cada deploy. Configure PostgreSQL no Coolify.",
    );
  }

  return NextResponse.json({
    storage,
    persistent: storage === "postgres",
    warnings,
  });
}