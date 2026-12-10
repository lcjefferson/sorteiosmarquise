import { readdir, readFile } from "fs/promises";
import path from "path";
import { getSql } from "./db";

let migrated = false;

async function runSqlFiles(dir: string, files: string[]) {
  const sql = getSql();
  for (const name of files) {
    const script = await readFile(path.join(dir, name), "utf8");
    await sql.unsafe(script);
  }
}

/** Executa migrations idempotentes. Seguro chamar no boot. */
export async function runMigrations(): Promise<void> {
  if (migrated) return;
  const sql = getSql();
  const dbDir = path.join(process.cwd(), "db");
  const schema = await readFile(path.join(dbDir, "schema.sql"), "utf8");
  await sql.unsafe(schema);
  await runSqlFiles(dbDir, ["migrate-legacy.sql"]);

  const { pgEnsureDefaultEvent } = await import("./events-pg");
  await pgEnsureDefaultEvent();

  migrated = true;
}