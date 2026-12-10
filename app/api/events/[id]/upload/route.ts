import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { updateEvent } from "@/lib/events";
import { formEntryToUpload } from "@/lib/upload-input";
import { saveEventImage } from "@/lib/uploads";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await isAdminAuthenticated();
  if (!admin) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { id } = await context.params;
  const form = await request.formData();
  const kind = form.get("kind");
  const upload = formEntryToUpload(form.get("file"));

  if (kind !== "logo" && kind !== "cover") {
    return NextResponse.json({ error: "kind deve ser logo ou cover" }, { status: 400 });
  }
  if (!upload) {
    return NextResponse.json({ error: "Arquivo obrigatório" }, { status: 400 });
  }

  try {
    const url = await saveEventImage(id, kind, upload);
    const patch = kind === "logo" ? { logoUrl: url } : { coverUrl: url };
    const event = await updateEvent(id, patch);
    if (!event) return NextResponse.json({ error: "Confra não encontrada" }, { status: 404 });
    return NextResponse.json({ ok: true, url, event });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Falha no upload";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}