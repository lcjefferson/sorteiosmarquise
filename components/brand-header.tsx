import Image from "next/image";

type Props = {
  compact?: boolean;
  showCapa?: boolean;
};

export function BrandHeader({ compact, showCapa }: Props) {
  return (
    <header className="relative w-full overflow-hidden rounded-2xl border border-marquise-gold/25 bg-marquise-panel">
      {showCapa ? (
        <div className="relative">
          <Image
            src="/capa-confra-2026.jpg"
            alt="Confra da Sede 2026"
            width={1200}
            height={400}
            className="h-28 w-full object-cover opacity-90 sm:h-36"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-marquise-panel via-transparent to-transparent" />
        </div>
      ) : null}
      <div
        className={`flex items-center gap-4 ${showCapa ? "absolute bottom-3 left-4 right-4" : "p-4"}`}
      >
        <Image
          src="/logo-grupo-marquise.png"
          alt="Grupo Marquise"
          width={compact ? 120 : 160}
          height={48}
          className="h-10 w-auto shrink-0 sm:h-12"
        />
        {!compact ? (
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-marquise-gold-light/90">
              Confra da Sede 2026
            </p>
            <h1 className="gold-text text-xl font-bold tracking-wide sm:text-2xl">Sorteios</h1>
          </div>
        ) : null}
      </div>
    </header>
  );
}