"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { BrandHeader } from "@/components/brand-header";
import { formatCpf, formatPhoneInput, isValidCpf, normalizeCpf } from "@/lib/store-helpers";

export default function CadastroPage() {
  const [nome, setNome] = useState("");
  const [setor, setSetor] = useState("");
  const [empresaFilial, setEmpresaFilial] = useState("");
  const [cpf, setCpf] = useState("");
  const [telefone, setTelefone] = useState("");
  const [aceite, setAceite] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");
  const [lookupEnabled, setLookupEnabled] = useState(false);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupMessage, setLookupMessage] = useState("");
  /** CPF atual, para descartar respostas de um CPF que já mudou. */
  const cpfRef = useRef("");

  useEffect(() => {
    fetch("/api/cpf")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { enabled?: boolean } | null) => setLookupEnabled(j?.enabled === true))
      .catch(() => undefined);
  }, []);

  async function lookupName(asked: string) {
    setLookupBusy(true);
    setLookupMessage("");
    try {
      const res = await fetch("/api/cpf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cpf: asked, aceite }),
      });
      const json = (await res.json()) as { nome?: string; error?: string };
      if (cpfRef.current !== asked) return;
      if (res.ok && json.nome) setNome(json.nome);
      else setLookupMessage(json.error ?? "Digite seu nome para continuar.");
    } catch {
      if (cpfRef.current === asked) setLookupMessage("Sem conexão. Digite seu nome para continuar.");
    } finally {
      setLookupBusy(false);
    }
  }

  // busca automática assim que o CPF está completo e os termos foram aceitos
  useEffect(() => {
    if (lookupEnabled && aceite && isValidCpf(cpf)) void lookupName(normalizeCpf(cpf));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookupEnabled, aceite, cpf]);

  /** O nome só pode ser digitado se a consulta estiver desligada ou não devolver um nome. */
  const nomeTravado = lookupEnabled && !lookupMessage;

  function onTelefoneChange(value: string) {
    setTelefone(formatPhoneInput(value));
  }

  function onCpfChange(value: string) {
    const digits = normalizeCpf(value).slice(0, 11);
    if (lookupEnabled && digits !== cpfRef.current) setNome("");
    cpfRef.current = digits;
    setLookupMessage("");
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
          aceite,
        }),
      });
      const json = (await res.json()) as { error?: string; participant?: { nome: string } };
      if (!res.ok) {
        setStatus("error");
        setMessage(json.error ?? "Não foi possível cadastrar");
        return;
      }
      setStatus("ok");
      setMessage(`Cadastro confirmado! Boa sorte, ${(json.participant?.nome ?? nome).split(" ")[0]}!`);
      setNome("");
      setSetor("");
      setEmpresaFilial("");
      setCpf("");
      cpfRef.current = "";
      setLookupMessage("");
      setTelefone("");
      setAceite(false);
    } catch {
      setStatus("error");
      setMessage("Sem conexão com o servidor. Avise a equipe de TI.");
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/15 bg-black/30 px-4 py-4 text-lg text-white outline-none focus:border-marquise-orange";

  const aceiteField = (
    <label className="flex items-start gap-3 text-sm text-white/70">
      <input
        type="checkbox"
        className="mt-0.5 h-5 w-5 shrink-0 accent-marquise-orange"
        checked={aceite}
        onChange={(e) => setAceite(e.target.checked)}
        required
      />
      <span>
        Li e aceito os termos: meus dados (nome, CPF, setor, empresa e telefone) serão usados para
        os sorteios desta confra e, se eu ganhar, meu nome, setor, empresa e o final do telefone
        aparecerão no telão.
      </span>
    </label>
  );

  return (
    <main className="mx-auto min-h-screen max-w-xl p-4 pb-10 sm:p-6">
      <BrandHeader compact showCapa />
      <p className="mt-6 text-center text-base text-white/75">
        Preencha para participar dos sorteios da noite.{" "}
        <strong className="text-white">Um cadastro por pessoa.</strong>
      </p>
      <p className="mt-3 text-center text-base text-white/75">
        <strong className="text-marquise-orange">Importante:</strong> O sorteio só será válido para os
        colaboradores que estiverem presentes na hora do sorteio.
      </p>

      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-4">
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
        {lookupEnabled ? (
          <>
            {aceiteField}
            {lookupMessage ? (
              <p role="status" className="text-sm text-amber-200">
                {lookupMessage}
              </p>
            ) : null}
          </>
        ) : null}
        <label className="flex flex-col gap-1 text-sm text-white/70">
          Nome completo
          <input
            className={inputClass}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            autoComplete="name"
            readOnly={nomeTravado}
            aria-busy={lookupBusy}
            placeholder={
              nomeTravado ? (lookupBusy ? "Buscando…" : "Preenchido automaticamente pelo CPF") : ""
            }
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
            placeholder="Ex.: Grupo Marquise"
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
            onChange={(e) => onTelefoneChange(e.target.value)}
            placeholder="(85) 99999-9999"
            required
          />
        </label>

        {lookupEnabled ? null : aceiteField}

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