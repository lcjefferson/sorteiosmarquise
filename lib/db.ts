import postgres from "postgres";

declare global {
  // eslint-disable-next-line no-var
  var __sorteioSql: ReturnType<typeof postgres> | undefined;
}

export function getSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL não configurada");
  }

  if (!globalThis.__sorteioSql) {
    globalThis.__sorteioSql = postgres(url, {
      max: 10,
      idle_timeout: 20,
      connect_timeout: 10,
    });
  }
  return globalThis.__sorteioSql;
}