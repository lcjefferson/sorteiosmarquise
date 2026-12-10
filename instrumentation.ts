export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  if (!process.env.DATABASE_URL?.trim()) {
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "[sorteios] DATABASE_URL ausente — usando arquivo local. Dados e imagens NÃO persistem após redeploy. Configure PostgreSQL no Coolify.",
      );
    }
    return;
  }

  const { ensureDbReady } = await import("./lib/ensure-db");
  await ensureDbReady();
}