"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BrandHeader } from "@/components/brand-header";
import { AdminEventsPanel } from "@/components/admin-events-panel";
import { AdminCpfApiPanel } from "@/components/admin-cpf-api-panel";
import type { Participant, Prize } from "@/lib/types";
import { useDisplayStream } from "@/hooks/use-display-stream";

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [pin, setPin] = useState("");
  const [loginError, setLoginError] = useState("");
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [newPrize, setNewPrize] = useState("");
  const [newPrizeDesc, setNewPrizeDesc] = useState("");
  const [busy, setBusy] = useState("");
  const [storageWarning, setStorageWarning] = useState("");
  const { data: display } = useDisplayStream();

  const participantById = useMemo(() => {
    const map = new Map<string, Participant>();
    for (const p of participants) map.set(p.id, p);
    return map;
  }, [participants]);

  const loadData = useCallback(async () => {
    const [pRes, prRes] = await Promise.all([
      fetch("/api/participants"),
      fetch("/api/prizes"),
    ]);
    if (pRes.ok) {
      const j = (await pRes.json()) as { participants: Participant[] };
      setParticipants(j.participants);
    }
    if (prRes.ok) {
      const j = (await prRes.json()) as { prizes: Prize[] };
      setPrizes(j.prizes);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/session")
      .then((r) => r.json())
      .then((j: { authenticated: boolean }) => {
        setAuthed(j.authenticated);
        if (j.authenticated) {
          void loadData();
          fetch("/api/config")
            .then((r) => (r.ok ? r.json() : null))
            .then((cfg: { warnings?: string[]; persistent?: boolean } | null) => {
              if (cfg?.warnings?.[0]) setStorageWarning(cfg.warnings[0]);
              else if (cfg && cfg.persistent === false) {
                setStorageWarning(
                  "Dados não estão persistindo no banco. Configure DATABASE_URL + PostgreSQL no Coolify.",
                );
              }
            })
            .catch(() => undefined);
        }
      });
  }, [loadData]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    if (!res.ok) {
      setLoginError("PIN incorreto");
      return;
    }
    setAuthed(true);
    void loadData();
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthed(false);
  }

  async function addPrize(e: React.FormEvent) {
    e.preventDefault();
    if (!newPrize.trim()) return;
    setBusy("prize");
    await fetch("/api/prizes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome: newPrize, descricao: newPrizeDesc }),
    });
    setNewPrize("");
    setNewPrizeDesc("");
    setBusy("");
    await loadData();
  }

  async function removePrize(id: string, drawn: boolean) {
    const msg = drawn
      ? "Este prêmio já foi sorteado. Excluir apaga o histórico deste prêmio e libera o ganhador para outro sorteio. Continuar?"
      : "Excluir este prêmio?";
    if (!confirm(msg)) return;
    const res = await fetch(`/api/prizes?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const j = (await res.json()) as { error?: string };
    if (!res.ok) alert(j.error ?? "Erro ao excluir prêmio");
    await loadData();
  }

  async function removeParticipant(id: string, nome: string) {
    if (!confirm(`Excluir o cadastro de ${nome}? Esta pessoa deixa de participar dos sorteios.`)) return;
    const res = await fetch(`/api/participants?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const j = (await res.json()) as { error?: string };
    if (!res.ok) alert(j.error ?? "Erro ao excluir participante");
    await loadData();
  }

  async function removeDuplicateParticipants() {
    setBusy("dedup");
    const previewRes = await fetch("/api/participants?duplicates=preview");
    const preview = (await previewRes.json()) as { count?: number; error?: string };
    setBusy("");
    if (!previewRes.ok) {
      alert(preview.error ?? "Erro ao verificar duplicados");
      return;
    }
    const count = preview.count ?? 0;
    if (count === 0) {
      alert("Nenhum cadastro duplicado encontrado (mesmo CPF ou mesmo telefone).");
      return;
    }
    if (
      !confirm(
        `Remover ${count} cadastro(s) duplicado(s)?\n\nMantém o registro mais antigo. Se alguém já ganhou prêmio, esse cadastro é preservado.`,
      )
    ) {
      return;
    }
    setBusy("dedup");
    const res = await fetch("/api/participants?duplicates=true", { method: "DELETE" });
    const j = (await res.json()) as { error?: string; removed?: number };
    setBusy("");
    if (!res.ok) {
      alert(j.error ?? "Erro ao remover duplicados");
      return;
    }
    alert(j.removed ? `${j.removed} duplicado(s) removido(s).` : "Nenhum duplicado removido.");
    await loadData();
  }

  async function clearAllParticipants() {
    if (participants.length === 0) return;
    const n = participants.length;
    if (
      !confirm(
        `Apagar todos os ${n} cadastros desta confra?\n\nOs ganhadores nos prêmios serão limpos, o telão volta para aguardando e os dados não podem ser recuperados.`,
      )
    ) {
      return;
    }
    setBusy("clear-all");
    const res = await fetch("/api/participants?all=true", { method: "DELETE" });
    const j = (await res.json()) as { error?: string; deleted?: number };
    setBusy("");
    if (!res.ok) {
      alert(j.error ?? "Erro ao limpar cadastros");
      return;
    }
    await loadData();
  }

  async function startRaffle(prizeId: string) {
    if (!confirm("Iniciar sorteio deste prêmio no telão?")) return;
    setBusy(prizeId);
    const res = await fetch("/api/raffle/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prizeId }),
    });
    const j = (await res.json()) as { error?: string };
    setBusy("");
    if (!res.ok) alert(j.error ?? "Erro ao sortear");
    await loadData();
  }

  async function backToIdle() {
    setBusy("idle");
    await fetch("/api/display/idle", { method: "POST" });
    setBusy("");
  }

  function exportCsv() {
    const header = "nome;cpf;setor;empresa_filial;telefone;cadastro_em";
    const rows = participants.map((p) =>
      [p.nome, p.cpf, p.setor, p.empresaFilial, p.telefone, p.createdAt]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(";"),
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `participantes-confra-2026-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (authed === null) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <p className="text-white/60">Carregando…</p>
      </main>
    );
  }

  if (!authed) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 p-6">
        <BrandHeader />
        <form onSubmit={login} className="rounded-2xl border border-white/10 bg-marquise-panel p-6">
          <h2 className="text-lg font-semibold">Acesso administrativo</h2>
          <input
            type="password"
            inputMode="numeric"
            className="mt-4 w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="PIN"
            required
          />
          {loginError ? <p className="mt-2 text-sm text-red-400">{loginError}</p> : null}
          <button
            type="submit"
            className="mt-4 w-full rounded-xl bg-marquise-gold py-3 font-semibold text-marquise-dark"
          >
            Entrar
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl p-4 pb-16 sm:p-8">
      <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
        <div className="flex gap-3">
          <Link href="/telao" target="_blank" className="text-sm text-white/70 underline">
            Abrir telão
          </Link>
          <button type="button" onClick={() => void logout()} className="text-sm text-white/50 underline">
            Sair
          </button>
        </div>
      </div>
      <BrandHeader key={display.branding?.id} />

      {storageWarning ? (
        <div className="mt-4 rounded-xl border border-red-400/40 bg-red-950/40 px-4 py-3 text-sm text-red-100">
          {storageWarning}
        </div>
      ) : null}

      <AdminEventsPanel onChanged={() => void loadData()} />

      <AdminCpfApiPanel />

      <section className="mt-8 rounded-2xl border border-white/10 bg-marquise-panel p-5">
        <h2 className="text-lg font-semibold">Status do telão</h2>
        <p className="mt-2 text-sm text-white/70">
          Fase: <strong className="text-white">{display.phase}</strong>
          {display.prize ? ` · Prêmio: ${display.prize.nome}` : ""}
          {display.phase === "countdown" ? ` · ${display.countdownSeconds}s` : ""}
        </p>
        <p className="text-sm text-white/60">
          {display.participantCount} cadastros · {display.eligibleCount} elegíveis ao sorteio
        </p>
        <p className="mt-1 text-xs text-white/45">
          Regra: uma vitória por pessoa (CPF/telefone). Sorteio aleatório uniforme entre quem ainda não ganhou;
          cadastros duplicados não aumentam a chance.
        </p>
        {display.phase === "winner" ? (
          <button
            type="button"
            disabled={busy === "idle"}
            onClick={() => void backToIdle()}
            className="mt-4 rounded-lg bg-marquise-gold px-4 py-2 text-sm font-semibold text-marquise-dark hover:opacity-90 disabled:opacity-50"
          >
            Liberar próximo sorteio agora
          </button>
        ) : null}
        {display.phase !== "idle" ? (
          <p className="mt-3 text-sm text-marquise-gold-light/90">
            {display.phase === "countdown"
              ? "Contagem no telão — aguarde terminar para o próximo sorteio."
              : "Ganhador no telão — em ~15s volta sozinho ou use o botão acima."}
          </p>
        ) : null}
      </section>

      <section className="mt-8 rounded-2xl border border-white/10 bg-marquise-panel p-5">
        <h2 className="text-lg font-semibold">Prêmios</h2>
        {display.phase !== "idle" ? (
          <p className="mt-2 text-sm text-white/55">
            Botão Sortear libera quando o telão estiver em <strong className="text-white">aguardando</strong> (fase idle).
          </p>
        ) : null}
        <form onSubmit={addPrize} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            className="flex-1 rounded-xl border border-white/15 bg-black/30 px-3 py-2"
            placeholder="Nome (ex.: Notebook)"
            value={newPrize}
            onChange={(e) => setNewPrize(e.target.value)}
          />
          <input
            className="flex-1 rounded-xl border border-white/15 bg-black/30 px-3 py-2"
            placeholder="Descrição (opcional)"
            value={newPrizeDesc}
            onChange={(e) => setNewPrizeDesc(e.target.value)}
          />
          <button
            type="submit"
            disabled={busy === "prize"}
            className="rounded-xl bg-marquise-orange px-4 py-2 font-medium text-white"
          >
            Adicionar
          </button>
        </form>
        <ul className="mt-4 divide-y divide-white/10">
          {prizes.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div>
                <p className="font-medium">
                  {p.nome}
                  {p.winnerId ? (
                    <span className="ml-2 text-sm text-emerald-400">(sorteado)</span>
                  ) : null}
                </p>
                {p.descricao ? <p className="text-sm text-white/55">{p.descricao}</p> : null}
                {p.winnerId ? (
                  <p className="mt-1 text-sm font-medium text-emerald-300">
                    Ganhador: {participantById.get(p.winnerId)?.nome ?? "Cadastro removido"}
                  </p>
                ) : null}
              </div>
              <div className="flex gap-2">
                {!p.winnerId ? (
                  <button
                    type="button"
                    disabled={
                      busy === p.id ||
                      display.phase === "countdown" ||
                      display.phase === "winner"
                    }
                    onClick={() => void startRaffle(p.id)}
                    className="rounded-lg bg-marquise-gold px-3 py-2 text-sm font-semibold text-marquise-dark disabled:opacity-50"
                  >
                    Sortear
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => void removePrize(p.id, Boolean(p.winnerId))}
                  className="rounded-lg border border-white/15 px-3 py-2 text-sm text-white/60"
                >
                  Excluir
                </button>
              </div>
            </li>
          ))}
          {prizes.length === 0 ? (
            <li className="py-4 text-sm text-white/50">Nenhum prêmio cadastrado ainda.</li>
          ) : null}
        </ul>
      </section>

      <section className="mt-8 rounded-2xl border border-white/10 bg-marquise-panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Participantes ({participants.length})</h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="rounded-lg border border-white/15 px-3 py-2 text-sm"
            >
              Exportar CSV
            </button>
            <button
              type="button"
              disabled={participants.length === 0 || busy === "dedup"}
              onClick={() => void removeDuplicateParticipants()}
              className="rounded-lg border border-amber-400/40 px-3 py-2 text-sm text-amber-100 disabled:opacity-50"
            >
              Remover duplicados
            </button>
            <button
              type="button"
              disabled={participants.length === 0 || busy === "clear-all"}
              onClick={() => void clearAllParticipants()}
              className="rounded-lg border border-red-400/40 px-3 py-2 text-sm text-red-200 disabled:opacity-50"
            >
              Limpar todos
            </button>
          </div>
        </div>
        <div className="mt-4 max-h-96 overflow-auto rounded-xl border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-marquise-panel text-white/60">
              <tr>
                <th className="p-2">Nome</th>
                <th className="p-2">CPF</th>
                <th className="p-2">Setor</th>
                <th className="p-2">Empresa</th>
                <th className="p-2">Telefone</th>
                <th className="p-2 w-24" />
              </tr>
            </thead>
            <tbody>
              {participants.map((p) => (
                <tr key={p.id} className="border-t border-white/5">
                  <td className="p-2">{p.nome}</td>
                  <td className="p-2 whitespace-nowrap">{p.cpf}</td>
                  <td className="p-2">{p.setor}</td>
                  <td className="p-2">{p.empresaFilial}</td>
                  <td className="p-2 whitespace-nowrap">{p.telefone}</td>
                  <td className="p-2 text-right">
                    <button
                      type="button"
                      onClick={() => void removeParticipant(p.id, p.nome)}
                      className="rounded-lg border border-white/15 px-2 py-1 text-xs text-white/60"
                    >
                      Excluir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
