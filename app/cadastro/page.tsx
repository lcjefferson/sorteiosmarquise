"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { BrandHeader } from "@/components/brand-header";
import { formatCpf, normalizeCpf } from "@/lib/store-helpers";

export default function CadastroPage() {
  const [nome, setNome] = useState("");
  const [setor, setSetor] = useState("");
  const [empresaFilial, setEmpresaFilial] = useState("");
  const [cpf, setCpf] = useState("");
  const [telefone, setTelefone] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  function onCpfChange(value: string) {
    const digits = normalizeCpf(value).slice(0, 11);
    if (digits.length <= 3) setCpf(digits);
    else if (digits.length <= 6) setCpf(`${digits.slice(0, 3)}.${digits.slice(3)}`);
    else if (digits.length <= 9) {
      setCpf(`${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`);
    } else {
      setCpf(`${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome,
          setor,
          empresaFilial,
          cpf: formatCpf(cpf),
          telefone,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatus("error");
        setMessage(json.error ?? "Não foi possível cadastrar");
        return;
      }
      setStatus("ok");
      setMessage(`Cadastro confirmado! Boa sorte, ${nome.split(" ")[0]}!`);
      setNome("");
      setSetor("");
      setEmpresaFilial("");
      setCpf("");
      setTelefone("");
    } catch {
      setStatus("error");
      setMessage("Sem conexão com o servidor. Avise a equipe de TI.");
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/15 bg-black/30 px-4 py-4 text-lg text-white outline-none focus:border-marquise-orange";

  return (
    <main className="mx-auto min-h-screen max-w-xl p-4 pb-10 sm:p-6">
      <div className="mb-4 flex justify-end">
        <Link href="/" className="text-sm text-marquise-gold-light/80 underline">
          Início
        </Link>
      </div>
      <BrandHeader compact showCapa />
      <p className="mt-6 text-center text-base text-white/75">
        Preencha para participar dos sorteios da noite. <strong className="text-white">Um CPF por pessoa.</strong>
      </p>

      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm text-white/70">
          Nome completo
          <input
            className={inputClass}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            autoComplete="name"
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-white/70">
          CPF
          <input
            className={inputClass}
            inputMode="numeric"
            autoComplete="off"
            value={cpf}
            onChange={(e) => onCpfChange(e.target.value)}
            placeholder="000.000.000-00"
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-white/70">
          Setor
          <input
            className={inputClass}
            value={setor}
            onChange={(e) => setSetor(e.target.value)}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-white/70">
          Empresa
          <input
            type="text"
            className={inputClass}
            value={empresaFilial}
            onChange={(e) => setEmpresaFilial(e.target.value)}
            placeholder="Ex.: Marquise Transportes — Curitiba"
            autoComplete="organization"
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-white/70">
          Telefone (com DDD)
          <input
            className={inputClass}
            type="tel"
            inputMode="tel"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            placeholder="(41) 99999-9999"
            required
          />
        </label>

        <button
          type="submit"
          disabled={status === "loading"}
          className="mt-2 rounded-xl bg-marquise-orange py-4 text-lg font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {status === "loading" ? "Enviando…" : "Confirmar cadastro"}
        </button>
      </form>

      {message ? (
        <p
          role="alert"
          className={`mt-6 rounded-xl border p-4 text-center text-base ${
            status === "ok"
              ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-100"
              : "border-red-500/40 bg-red-950/40 text-red-100"
          }`}
        >
          {message}
        </p>
      ) : null}
    </main>
  );
}