import { readFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Defina DATABASE_URL");
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.join(__dirname, "..", "db", "schema.sql");
const script = await readFile(schemaPath, "utf8");

const sql = postgres(url, { max: 1 });
try {
  await sql.unsafe(script);
  console.log("Migrations OK");
} finally {
  await sql.end();
}