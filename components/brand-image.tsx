"use client";

import { useEffect, useState } from "react";
import { DEFAULT_COVER_URL, DEFAULT_LOGO_URL } from "@/lib/event-defaults";

type Props = {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  fallback?: "logo" | "cover";
};

function fallbackSrc(kind?: "logo" | "cover") {
  return kind === "cover" ? DEFAULT_COVER_URL : DEFAULT_LOGO_URL;
}

/** Imagens estáticas ou uploads dinâmicos (/api/media/...). */
export function BrandImage({ src, alt, className, priority, fallback }: Props) {
  const [current, setCurrent] = useState(src || fallbackSrc(fallback));

  useEffect(() => {
    setCurrent(src || fallbackSrc(fallback));
  }, [src, fallback]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={current}
      alt={alt}
      className={className}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => {
        const next = fallbackSrc(fallback);
        if (current !== next) setCurrent(next);
      }}
    />
  );
}
