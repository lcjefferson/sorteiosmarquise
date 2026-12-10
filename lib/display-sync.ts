import { toPublicDisplay } from "./display";
import { readStore, saveDisplay } from "./store";
import type { PublicDisplayPayload, Store } from "./types";

export async function loadPublicDisplay(): Promise<PublicDisplayPayload> {
  const store = await readStore();
  const before = JSON.stringify(store.display);
  const payload = toPublicDisplay(store);
  if (JSON.stringify(store.display) !== before) {
    await saveDisplay(store.display);
  }
  return payload;
}

export async function loadStoreAndSync(): Promise<Store> {
  const store = await readStore();
  const before = JSON.stringify(store.display);
  toPublicDisplay(store);
  if (JSON.stringify(store.display) !== before) {
    await saveDisplay(store.display);
  }
  return store;
}