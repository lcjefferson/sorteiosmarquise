import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getEventById, updateEvent } from "@/lib/events";
import { formEntryToUpload } from "@/lib/upload-input";
import { getStorageMode } from "@/lib/storage-mode";
import { saveEventImage } from "@/lib/uploads";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ error: "Use POST para enviar imagens." }, { status: 405 });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await isAdminAuthenticated();
  if (!admin) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { id } = await context.params;
  const storage = getStorageMode();

  const existing = await getEventById(id);
  if (!existing) {
    return NextResponse.json(
      {
        error:
          "Confra não encontrada neste servidor. Recarregue o Admin (F5). Em produção, configure DATABASE_URL + PostgreSQL no Coolify.",
        code: "event_not_found",
        storage,
      },
      { status: 404 },
    );
  }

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
    if (!event) {
      return NextResponse.json(
        {
          error: "Imagem enviada, mas a confra sumiu ao salvar. Recarregue o Admin.",
          code: "event_update_failed",
          storage,
        },
        { status: 409 },
      );
    }
    return NextResponse.json({ ok: true, url, event, storage });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Falha no upload";
    return NextResponse.json({ error: message, storage }, { status: 400 });
  }
}