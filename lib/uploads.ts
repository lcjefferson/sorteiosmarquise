import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { isPostgresStorage } from "./storage-mode";

const UPLOAD_ROOT = path.resolve(process.cwd(), "data", "uploads");

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_BYTES = 8 * 1024 * 1024;

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

export type StoredImage = {
  bytes: Uint8Array;
  mime: string;
};

export function mediaUrl(eventId: string, kind: "logo" | "cover", filename: string): string {
  return `/api/media/${eventId}/${kind}/${filename}`;
}

function extFromMime(mime: string): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/gif") return "gif";
  return "jpg";
}

function mimeFromFile(file: File): string | null {
  const t = file.type.trim().toLowerCase();
  if (ALLOWED.has(t)) return t;
  const ext = path.extname(file.name).slice(1).toLowerCase();
  const mime = MIME_BY_EXT[ext];
  return mime && ALLOWED.has(mime) ? mime : null;
}

function bytesFromRow(raw: unknown): Uint8Array | null {
  if (raw == null) return null;
  if (raw instanceof Uint8Array) return new Uint8Array(raw);
  if (Buffer.isBuffer(raw)) return new Uint8Array(raw);
  if (typeof raw === "string") {
    if (raw.startsWith("\\x")) {
      return new Uint8Array(Buffer.from(raw.slice(2), "hex"));
    }
    return new Uint8Array(Buffer.from(raw, "base64"));
  }
  if (Array.isArray(raw)) return new Uint8Array(raw);
  return null;
}

export function resolveUploadPath(eventId: string, kind: string, filename: string): string {
  const safeEvent = path.basename(eventId);
  const safeKind = kind === "logo" || kind === "cover" ? kind : "_";
  const safeName = path.basename(filename);
  const resolved = path.resolve(UPLOAD_ROOT, safeEvent, safeKind, safeName);
  const prefix = UPLOAD_ROOT.endsWith(path.sep) ? UPLOAD_ROOT : UPLOAD_ROOT + path.sep;
  if (!resolved.startsWith(prefix)) {
    throw new Error("Caminho inválido");
  }
  return resolved;
}

async function persistToPostgres(
  eventId: string,
  kind: "logo" | "cover",
  filename: string,
  mime: string,
  bytes: Buffer,
): Promise<void> {
  const { getSql } = await import("./db");
  const sql = getSql();
  await sql`
    insert into event_images (event_id, kind, filename, mime, bytes)
    values (${eventId}::uuid, ${kind}, ${filename}, ${mime}, ${bytes})
    on conflict (event_id, kind, filename) do update set
      mime = excluded.mime,
      bytes = excluded.bytes
  `;
}

async function readFromPostgres(
  eventId: string,
  kind: string,
  filename: string,
): Promise<StoredImage | null> {
  if (!isPostgresStorage()) return null;
  try {
    const { getSql } = await import("./db");
    const sql = getSql();
    const rows = await sql<{ mime: string; bytes: unknown }[]>`
      select mime, bytes from event_images
      where event_id = ${eventId}::uuid and kind = ${kind} and filename = ${filename}
      limit 1
    `;
    const row = rows[0];
    if (!row) return null;
    const bytes = bytesFromRow(row.bytes);
    if (!bytes || bytes.length === 0) return null;
    return { mime: row.mime, bytes };
  } catch {
    return null;
  }
}

async function writeToDisk(eventId: string, kind: "logo" | "cover", filename: string, buffer: Buffer) {
  try {
    const dest = resolveUploadPath(eventId, kind, filename);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, buffer);
  } catch {
    /* Em produção o Postgres é a fonte da verdade. */
  }
}

export async function saveEventImage(
  eventId: string,
  kind: "logo" | "cover",
  file: File,
): Promise<string> {
  const mime = mimeFromFile(file);
  if (!mime) {
    throw new Error("Formato não suportado. Use JPG, PNG ou WebP.");
  }
  if (file.size > MAX_BYTES) throw new Error("Imagem muito grande (máx. 8 MB)");

  const ext = extFromMime(mime);
  const filename = `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (isPostgresStorage()) {
    const { ensureDbReady } = await import("./ensure-db");
    await ensureDbReady();
    try {
      await persistToPostgres(eventId, kind, filename, mime, buffer);
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "erro no banco";
      throw new Error(`Não foi possível salvar a imagem no servidor (${detail})`);
    }
  } else {
    const dest = resolveUploadPath(eventId, kind, filename);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, buffer);
  }

  await writeToDisk(eventId, kind, filename, buffer);
  return mediaUrl(eventId, kind, filename);
}

export async function readEventImage(
  eventId: string,
  kind: string,
  filename: string,
): Promise<StoredImage | null> {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "jpg";
  const fallbackMime = MIME_BY_EXT[ext] ?? "application/octet-stream";

  if (isPostgresStorage()) {
    const fromDb = await readFromPostgres(eventId, kind, filename);
    if (fromDb) return fromDb;
  }

  try {
    const filePath = resolveUploadPath(eventId, kind, filename);
    const buffer = await fs.readFile(filePath);
    return { bytes: new Uint8Array(buffer), mime: fallbackMime };
  } catch {
    return readFromPostgres(eventId, kind, filename);
  }
}