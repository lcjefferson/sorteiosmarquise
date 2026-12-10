export function usePostgresStorage(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export type StorageMode = "postgres" | "local-file";

export function getStorageMode(): StorageMode {
  return usePostgresStorage() ? "postgres" : "local-file";
}