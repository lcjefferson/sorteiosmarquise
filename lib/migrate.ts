import { readFile } from "fs/promises";
import path from "path";
import { getSql } from "./db";

let migrated = false;

/** Executa schema SQL idempotente (IF NOT EXISTS). Seguro chamar no boot. */
export async function runMigrations(): Promise<void> {
  if (migrated) return;
  const sql = getSql();
  const schemaPath = path.join(process.cwd(), "db", "schema.sql");
  const script = await readFile(schemaPath, "utf8");
  await sql.unsafe(script);
  migrated = true;
}