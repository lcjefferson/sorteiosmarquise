export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (!process.env.DATABASE_URL?.trim()) return;

  const { ensureDbReady } = await import("./lib/ensure-db");
  await ensureDbReady();
}