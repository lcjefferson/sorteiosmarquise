import path from "path";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

export type UploadInput = {
  name: string;
  type: string;
  size: number;
  arrayBuffer(): Promise<ArrayBuffer>;
};

export function formEntryToUpload(entry: FormDataEntryValue | null): UploadInput | null {
  if (!entry || typeof entry === "string") return null;
  if (!(entry instanceof Blob)) return null;

  const name =
    "name" in entry && typeof (entry as File).name === "string" && (entry as File).name.trim()
      ? (entry as File).name
      : "upload.png";

  return {
    name,
    type: entry.type || "",
    size: entry.size,
    arrayBuffer: () => entry.arrayBuffer(),
  };
}

export function mimeFromUpload(file: UploadInput): string | null {
  const t = file.type.trim().toLowerCase();
  if (ALLOWED.has(t)) return t;
  const ext = path.extname(file.name).slice(1).toLowerCase();
  const mime = MIME_BY_EXT[ext];
  return mime && ALLOWED.has(mime) ? mime : null;
}