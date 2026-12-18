import { promises as fs } from "fs";
import path from "path";
import { getSql } from "./db";
import { ensureDbReady } from "./ensure-db";
import { isPostgresStorage } from "./storage-mode";

/** Configuração global da API de CPF (vale para todas as confras). A chave só é lida no servidor. */
export type CpfApiSettings = { enabled: boolean; apiKey: string };

const SETTINGS_KEY = "cpf_api";
const SETTINGS_PATH = path.join(process.cwd(), "data", "settings.json");

function parse(raw: string | undefined): CpfApiSettings {
  if (!raw) return { enabled: false, apiKey: "" };
  const value = JSON.parse(raw) as Partial<CpfApiSettings>;
  return { enabled: value.enabled === true, apiKey: value.apiKey ?? "" };
}

export async function readCpfApiSettings(): Promise<CpfApiSettings> {
  if (isPostgresStorage()) {
    await ensureDbReady();
    const rows = await getSql()<{ value: string }[]>`
      select value from app_settings where key = ${SETTINGS_KEY}
    `;
    return parse(rows[0]?.value);
  }
  try {
    return parse(await fs.readFile(SETTINGS_PATH, "utf8"));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return parse(undefined);
    throw err;
  }
}

export async function saveCpfApiSettings(settings: CpfApiSettings): Promise<void> {
  const value = JSON.stringify(settings);
  if (isPostgresStorage()) {
    await ensureDbReady();
    await getSql()`
      insert into app_settings (key, value) values (${SETTINGS_KEY}, ${value})
      on conflict (key) do update set value = excluded.value
    `;
    return;
  }
  await fs.mkdir(path.dirname(SETTINGS_PATH), { recursive: true });
  await fs.writeFile(SETTINGS_PATH, value, { encoding: "utf8", mode: 0o600 });
}
