"use client";

import type { PublicBranding } from "@/lib/types";
import { useEventBranding } from "@/hooks/use-event-branding";
import { BrandImage } from "@/components/brand-image";

type Props = {
  compact?: boolean;
  showCapa?: boolean;
  branding?: PublicBranding;
};

export function BrandHeader({ compact, showCapa, branding: brandingProp }: Props) {
  const fromHook = useEventBranding();
  const b = brandingProp ?? fromHook;

  return (
    <header className="relative w-full overflow-hidden rounded-2xl border border-marquise-gold/25 bg-marquise-panel">
      {showCapa ? (
        <div className="relative">
          <BrandImage
            src={b.coverUrl}
            alt={b.tituloLinha}
            fallback="cover"
            className="h-28 w-full object-cover opacity-90 sm:h-36"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-marquise-panel via-transparent to-transparent" />
        </div>
      ) : null}
      <div
        className={`flex items-center gap-4 ${showCapa ? "absolute bottom-3 left-4 right-4" : "p-4"}`}
      >
        <BrandImage
          src={b.logoUrl}
          alt={b.empresa}
          fallback="logo"
          className="h-10 w-auto max-w-[45%] object-contain sm:h-12"
          priority
        />
        {!compact ? (
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-marquise-gold-light/90">
              {b.tituloLinha}
            </p>
            <h1 className="gold-text text-xl font-bold tracking-wide sm:text-2xl">{b.subtitulo}</h1>
          </div>
        ) : null}
      </div>
    </header>
  );
}