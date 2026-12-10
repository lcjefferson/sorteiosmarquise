"use client";

import { useEffect, useState } from "react";
import { DEFAULT_COVER_URL, DEFAULT_LOGO_URL } from "@/lib/event-defaults";
import { withImageCacheBust } from "@/lib/media-url";

type Props = {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  fallback?: "logo" | "cover";
  cacheBust?: string | number;
};

function fallbackSrc(kind?: "logo" | "cover") {
  return kind === "cover" ? DEFAULT_COVER_URL : DEFAULT_LOGO_URL;
}

function displaySrc(src: string, cacheBust?: string | number) {
  if (!src) return "";
  return withImageCacheBust(src, cacheBust);
}

/** Imagens estáticas ou uploads dinâmicos (/api/media/...). */
export function BrandImage({ src, alt, className, priority, fallback, cacheBust }: Props) {
  const isMedia = src.startsWith("/api/media/");
  const initial = displaySrc(src, cacheBust) || fallbackSrc(fallback);
  const [current, setCurrent] = useState(initial);

  useEffect(() => {
    setCurrent(displaySrc(src, cacheBust) || fallbackSrc(fallback));
  }, [src, fallback, cacheBust]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={current}
      alt={alt}
      className={className}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => {
        if (isMedia) return;
        const next = fallbackSrc(fallback);
        if (current !== next) setCurrent(next);
      }}
    />
  );
}