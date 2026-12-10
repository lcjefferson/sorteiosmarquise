import { NextResponse } from "next/server";
import { readEventImage } from "@/lib/uploads";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ eventId: string; kind: string; filename: string }> },
) {
  const { eventId, kind, filename } = await context.params;
  if (kind !== "logo" && kind !== "cover") {
    return NextResponse.json({ error: "Inválido" }, { status: 400 });
  }

  const image = await readEventImage(eventId, kind, filename);
  if (!image) {
    return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  }

  const body = new Uint8Array(image.bytes);
  return new NextResponse(new Blob([body as BlobPart], { type: image.mime }), {
    headers: {
      "Content-Type": image.mime,
      "Cache-Control": "public, max-age=86400",
    },
  });
}
