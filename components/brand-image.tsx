"use client";

type Props = {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
};

/** Imagens estáticas ou uploads dinâmicos (/api/media/...). */
export function BrandImage({ src, alt, className, priority }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={className}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
    />
  );
}