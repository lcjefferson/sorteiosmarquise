"use client";

import { useCallback, useEffect, useState } from "react";
import type { ConfraEvent } from "@/lib/types";
import { BrandImage } from "@/components/brand-image";

export function AdminEventsPanel({ onChanged }: { onChanged?: () => void }) {
  const [events, setEvents] = useState<ConfraEvent[]>([]);
  const [editing, setEditing] = useState<ConfraEvent | null>(null);
  const [newNome, setNewNome] = useState("");
  const [newAno, setNewAno] = useState(new Date().getFullYear());
  const [msg, setMsg] = useState("");
  const [msgError, setMsgError] = useState(false);
  const [busy, setBusy] = useState("");
  const [previewVersion, setPreviewVersion] = useState(0);
  const [logoInputKey, setLogoInputKey] = useState(0);
  const [coverInputKey, setCoverInputKey] = useState(0);

  const load = useCallback(async () => {
    const res = await fetch("/api/events");
    if (!res.ok) return;
    const j = (await res.json()) as { events: ConfraEvent[] };
    setEvents(j.events);
    setEditing((prev) => {
      if (prev) {
        const updated = j.events.find((e) => e.id === prev.id);
        return updated ?? j.events.find((e) => e.isActive) ?? prev;
      }
      return j.events.find((e) => e.isActive) ?? j.events[0] ?? null;
    });
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!newNome.trim()) return;
    setBusy("create");
    await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome: newNome, ano: newAno }),
    });
    setNewNome("");
    setBusy("");
    setMsg("Nova confra criada. Edite a identidade e ative quando for usar.");
    await load();
  }

  async function saveTexts(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setBusy("save");
    const res = await fetch(`/api/events/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nome: editing.nome,
        subtitulo: editing.subtitulo,
        ano: editing.ano,
        empresa: editing.empresa,
      }),
    });
    setBusy("");
    if (res.ok) {
      setMsg("Dados salvos.");
      await load();
      onChanged?.();
    }
  }

  async function upload(kind: "logo" | "cover", file: File) {
    if (!editing) return;
    setMsgError(false);
    setBusy(kind);
    setMsg(kind === "logo" ? "Enviando logo…" : "Enviando capa…");
    try {
      const fd = new FormData();
      fd.set("kind", kind);
      fd.set("file", file);
      const res = await fetch(`/api/events/${editing.id}/upload`, {
        method: "POST",
        body: fd,
        credentials: "same-origin",
      });
      let j: { error?: string; event?: ConfraEvent } = {};
      try {
        j = (await res.json()) as { error?: string; event?: ConfraEvent };
      } catch {
        j = {};
      }
      if (!res.ok) {
        setMsgError(true);
        setMsg(j.error ?? `Erro no upload (HTTP ${res.status})`);
        return;
      }
      if (j.event) setEditing(j.event);
      setPreviewVersion(Date.now());
      if (kind === "logo") setLogoInputKey((k) => k + 1);
      else setCoverInputKey((k) => k + 1);
      setMsg(kind === "logo" ? "Logo atualizado." : "Capa atualizada.");
      await load();
      onChanged?.();
    } catch {
      setMsgError(true);
      setMsg("Falha de rede ao enviar a imagem. Tente de novo.");
    } finally {
      setBusy("");
    }
  }

  async function activate(id: string) {
    if (!confirm("Ativar esta confra? Cadastros e sorteios passam a valer para ela.")) return;
    setBusy("activate");
    await fetch(`/api/events/${id}/activate`, { method: "POST" });
    setBusy("");
    setMsg("Confra ativada.");
    await load();
    onChanged?.();
  }

  const input =
    "w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm";

  return (
    <section className="mt-8 rounded-2xl border border-white/10 bg-marquise-panel p-5">
      <h2 className="text-lg font-semibold">Confras e identidade visual</h2>
      <p className="mt-1 text-sm text-white/55">
        Crie uma confra por ano, envie logo e capa, e ative a que está acontecendo agora.
      </p>
      {msg ? (
        <p className={`mt-3 text-sm ${msgError ? "text-red-300" : "text-marquise-gold-light"}`}>{msg}</p>
      ) : null}

      <form onSubmit={createEvent} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
        <label className="flex-1 text-sm text-white/70">
          Nova confra (nome)
          <input className={`${input} mt-1`} value={newNome} onChange={(e) => setNewNome(e.target.value)} placeholder="Confra da Sede" />
        </label>
        <label className="w-28 text-sm text-white/70">
          Ano
          <input type="number" className={`${input} mt-1`} value={newAno} onChange={(e) => setNewAno(Number(e.target.value))} />
        </label>
        <button type="submit" disabled={busy === "create"} className="rounded-xl bg-marquise-orange px-4 py-2 text-sm font-medium text-white">
          Criar
        </button>
      </form>

      <ul className="mt-6 flex flex-col gap-2">
        {events.map((ev) => (
          <li
            key={ev.id}
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
              ev.isActive ? "border-marquise-gold/50 bg-marquise-gold/5" : "border-white/10"
            }`}
          >
            <span className="text-sm">
              {ev.nome} {ev.ano}
              {ev.isActive ? <span className="ml-2 text-emerald-400">(ativa)</span> : null}
            </span>
            <div className="flex gap-2">
              <button type="button" className="text-xs underline" onClick={() => setEditing(ev)}>
                Editar
              </button>
              {!ev.isActive ? (
                <button
                  type="button"
                  disabled={busy === "activate"}
                  className="text-xs underline text-marquise-gold-light"
                  onClick={() => void activate(ev.id)}
                >
                  Ativar
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      {editing ? (
        <form onSubmit={saveTexts} className="mt-8 border-t border-white/10 pt-6">
          <h3 className="font-medium">Editando: {editing.nome} {editing.ano}</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-white/70">
              Nome do evento
              <input className={`${input} mt-1`} value={editing.nome} onChange={(e) => setEditing({ ...editing, nome: e.target.value })} />
            </label>
            <label className="text-sm text-white/70">
              Subtítulo (ex.: Sorteios)
              <input className={`${input} mt-1`} value={editing.subtitulo} onChange={(e) => setEditing({ ...editing, subtitulo: e.target.value })} />
            </label>
            <label className="text-sm text-white/70">
              Ano
              <input type="number" className={`${input} mt-1`} value={editing.ano} onChange={(e) => setEditing({ ...editing, ano: Number(e.target.value) })} />
            </label>
            <label className="text-sm text-white/70">
              Empresa / grupo
              <input className={`${input} mt-1`} value={editing.empresa} onChange={(e) => setEditing({ ...editing, empresa: e.target.value })} />
            </label>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 p-3">
              <p className="text-xs text-white/50">Logo</p>
              <BrandImage
                src={editing.logoUrl}
                alt="Logo"
                fallback="logo"
                cacheBust={previewVersion || undefined}
                className="mt-2 h-14 max-w-full object-contain"
              />
              {busy === "logo" ? <p className="mt-1 text-xs text-white/50">Enviando…</p> : null}
              <input
                key={logoInputKey}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="mt-2 text-xs"
                disabled={busy === "logo"}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void upload("logo", f);
                }}
              />
            </div>
            <div className="rounded-xl border border-white/10 p-3">
              <p className="text-xs text-white/50">Capa / arte</p>
              <BrandImage
                src={editing.coverUrl}
                alt="Capa"
                fallback="cover"
                cacheBust={previewVersion || undefined}
                className="mt-2 h-20 w-full rounded-lg object-cover"
              />
              {busy === "cover" ? <p className="mt-1 text-xs text-white/50">Enviando…</p> : null}
              <input
                key={coverInputKey}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="mt-2 text-xs"
                disabled={busy === "cover"}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void upload("cover", f);
                }}
              />
            </div>
          </div>

          <button type="submit" disabled={busy === "save"} className="mt-4 rounded-xl bg-marquise-gold px-4 py-2 text-sm font-semibold text-marquise-dark">
            Salvar textos
          </button>
        </form>
      ) : null}
    </section>
  );
}