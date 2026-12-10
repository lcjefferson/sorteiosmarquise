import { runMigrations } from "./migrate";

let ready: Promise<void> | null = null;

export function ensureDbReady(): Promise<void> {
  if (!ready) {
    ready = runMigrations().catch((err) => {
      ready = null;
      throw err;
    });
  }
  return ready;
}