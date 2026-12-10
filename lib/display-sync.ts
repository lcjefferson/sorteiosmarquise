import { toPublicDisplay } from "./display";
import { readActiveStore, saveDisplay, type ActiveStoreView } from "./store";
import type { PublicDisplayPayload } from "./types";

export async function loadPublicDisplay(): Promise<PublicDisplayPayload> {
  const view = await readActiveStore();
  const before = JSON.stringify(view.display);
  const payload = toPublicDisplay(view);
  if (JSON.stringify(view.display) !== before) {
    await saveDisplay(view.display);
  }
  return payload;
}

export async function loadActiveViewAndSync(): Promise<ActiveStoreView> {
  const view = await readActiveStore();
  const before = JSON.stringify(view.display);
  toPublicDisplay(view);
  if (JSON.stringify(view.display) !== before) {
    await saveDisplay(view.display);
  }
  return view;
}