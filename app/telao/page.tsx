"use client";

import { BrandImage } from "@/components/brand-image";
import { useDisplayStream } from "@/hooks/use-display-stream";

export default function TelaoPage() {
  const { data, connected } = useDisplayStream();
  const b = data.branding;

  return (
    <div className="confetti-layer relative flex min-h-screen flex-col overflow-hidden bg-marquise-dark">
      <div className="absolute inset-0 overflow-hidden">
        <BrandImage
          src={b.coverUrl}
          alt=""
          fallback="cover"
          className="absolute inset-0 h-full w-full object-cover opacity-25"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-black/85" />
      </div>

      <header className="relative z-10 flex items-center justify-between px-8 py-6 sm:px-14">
        <BrandImage
          src={b.logoUrl}
          alt={b.empresa}
          fallback="logo"
          className="h-14 w-auto max-h-16 object-contain sm:h-16"
          priority
        />
        <div className="text-right text-sm sm:text-base">
          <p className="uppercase tracking-widest text-marquise-gold-light/80">{b.tituloLinha}</p>
          <p className="text-white/60">
            {connected ? `${data.participantCount} cadastros · ${data.eligibleCount} elegíveis` : "Conectando…"}
          </p>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
        {data.phase === "idle" && (
          <>
            <p className="mb-4 text-xl uppercase tracking-[0.35em] text-marquise-gold-light/90 sm:text-2xl">
              {b.subtitulo}
            </p>
            <h1 className="gold-text text-5xl font-black uppercase sm:text-7xl md:text-8xl">{b.nome}</h1>
            {data.prize ? (
              <p className="mt-10 max-w-3xl text-2xl text-white/85 sm:text-3xl">
                Próximo prêmio: <span className="font-bold text-marquise-gold-light">{data.prize.nome}</span>
              </p>
            ) : (
              <p className="mt-10 text-2xl text-white/70">Aguardando início dos sorteios</p>
            )}
          </>
        )}

        {data.phase === "countdown" && (
          <>
            <p className="mb-2 text-2xl uppercase tracking-widest text-marquise-gold-light sm:text-3xl">
              {data.prize?.nome}
            </p>
            <p className="mb-6 text-lg text-white/70">Preparados?</p>
            <div className="countdown-digit gold-text text-[8rem] font-black leading-none sm:text-[12rem] md:text-[16rem]">
              {data.countdownSeconds || "…"}
            </div>
          </>
        )}

        {data.phase === "winner" && data.winner && (
          <>
            <p className="text-xl uppercase tracking-[0.3em] text-marquise-orange sm:text-2xl">Parabéns!</p>
            <h2 className="mt-4 gold-text text-4xl font-bold sm:text-6xl md:text-7xl">{data.winner.nome}</h2>
            <p className="mt-6 text-2xl text-white/85 sm:text-3xl">
              {data.winner.setor} · {data.winner.empresaFilial}
            </p>
            <p className="mt-2 text-lg text-white/50">{data.winner.telefoneMasked}</p>
            {data.prize ? (
              <p className="mt-12 rounded-2xl border border-marquise-gold/40 bg-black/40 px-10 py-6 text-3xl font-semibold text-marquise-gold-light sm:text-4xl">
                Ganhou: {data.prize.nome}
              </p>
            ) : null}
          </>
        )}
      </main>

      <footer className="relative z-10 pb-8 text-center text-sm text-white/40">
        {b.empresa} — participação apenas com cadastro na entrada
      </footer>
    </div>
  );
}