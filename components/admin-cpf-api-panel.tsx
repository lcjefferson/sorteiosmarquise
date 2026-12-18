"use client";

import { FormEvent, useEffect, useState } from "react";

type Settings = { enabled: boolean; hasKey: boolean; keyHint: string };

export function AdminCpfApiPanel() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function apply(next: Settings) {
    setSettings(next);
    setEnabled(next.enabled);
    setApiKey("");
  }

  useEffect(() => {
    fetch("/api/admin/cpf-api")
      .then((r) => (r.ok ? (r.json() as Promise<Settings>) : Promise.reject()))
      .then(apply)
      .catch(() => setMessage("Não foi possível carregar a configuração."));
  }, []);

  async function save(body: { enabled: boolean; apiKey?: string; removeKey?: boolean }) {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/cpf-api", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as Settings & { error?: string };
      if (!res.ok) {
        setMessage(json.error ?? "Erro ao salvar");
        return;
      }
      apply(json);
      setMessage("Configuração salva.");
    } catch {
      setMessage("Erro ao salvar");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void save({ enabled, apiKey });
  }

  return (
    <section className="mt-8 rounded-2xl border border-white/10 bg-marquise-panel p-5">
      <h2 className="text-lg font-semibold">Consulta de CPF (opcional)</h2>
      <p className="mt-2 text-sm text-white/60">
        Quando ativada, o nome no cadastro vem do CPF e não pode ser alterado, usando a{" "}
        <a href="https://www.apicpf.com/docs" target="_blank" rel="noreferrer" className="underline">
          apicpf.com
        </a>
        . Consultas podem consumir créditos do seu plano, e quem acessar o cadastro consegue ver o
        nome ligado a um CPF.
      </p>
      <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={enabled}
            disabled={!settings}
            onChange={(e) => setEnabled(e.target.checked)}
          />
          Ativar consulta de CPF no cadastro
        </label>
        <input
          type="password"
          autoComplete="new-password"
          aria-label="Chave da API"
          className="rounded-xl border border-white/15 bg-black/30 px-3 py-2"
          placeholder={
            settings?.hasKey
              ? `Chave salva (final ${settings.keyHint}) — deixe vazio para manter`
              : "Chave da API (X-API-KEY)"
          }
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={busy || !settings}
            className="rounded-xl bg-marquise-orange px-4 py-2 font-medium text-white disabled:opacity-50"
          >
            Salvar
          </button>
          {settings?.hasKey ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (confirm("Remover a chave e desativar a consulta de CPF?")) {
                  void save({ enabled: false, removeKey: true });
                }
              }}
              className="rounded-lg border border-white/15 px-3 py-2 text-sm text-white/60"
            >
              Remover chave
            </button>
          ) : null}
        </div>
      </form>
      {message ? (
        <p role="status" className="mt-3 text-sm text-white/70">
          {message}
        </p>
      ) : null}
    </section>
  );
}
