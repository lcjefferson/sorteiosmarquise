export function withImageCacheBust(url: string, version?: string | number): string {
  if (!url.startsWith("/api/media/")) return url;
  const v = version ?? Date.now();
  return url.includes("?") ? `${url}&v=${v}` : `${url}?v=${v}`;
}