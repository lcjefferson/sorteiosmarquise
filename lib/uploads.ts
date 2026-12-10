import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";

const UPLOAD_ROOT = path.join(process.cwd(), "data", "uploads");

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_BYTES = 8 * 1024 * 1024;

export function mediaUrl(eventId: string, kind: "logo" | "cover", filename: string): string {
  return `/api/media/${eventId}/${kind}/${filename}`;
}

export async function saveEventImage(
  eventId: string,
  kind: "logo" | "cover",
  file: File,
): Promise<string> {
  if (!ALLOWED.has(file.type)) {
    throw new Error("Formato de imagem não suportado (use JPG, PNG ou WebP)");
  }
  if (file.size > MAX_BYTES) throw new Error("Imagem muito grande (máx. 8 MB)");

  const ext =
    file.type === "image/png"
      ? "png"
      : file.type === "image/webp"
        ? "webp"
        : file.type === "image/gif"
          ? "gif"
          : "jpg";

  const dir = path.join(UPLOAD_ROOT, eventId, kind);
  await fs.mkdir(dir, { recursive: true });

  const filename = `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(path.join(dir, filename), buffer);

  return mediaUrl(eventId, kind, filename);
}

export function resolveUploadPath(eventId: string, kind: string, filename: string): string {
  const safeName = path.basename(filename);
  const resolved = path.join(UPLOAD_ROOT, eventId, kind, safeName);
  if (!resolved.startsWith(UPLOAD_ROOT)) {
    throw new Error("Caminho inválido");
  }
  return resolved;
}