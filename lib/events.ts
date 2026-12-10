import type { ConfraEvent } from "./types";
import { isPostgresStorage } from "./storage-mode";
import { ensureDbReady } from "./ensure-db";
import {
  pgActivateEvent,
  pgCreateEvent,
  pgGetActiveEvent,
  pgGetEventById,
  pgListEvents,
  pgUpdateEvent,
} from "./events-pg";
import { jsonGetActiveEvent } from "./events-json";
import {
  jsonReadFullStore,
  jsonWriteFullStoreExport,
} from "./store-json";
import { randomUUID } from "crypto";
import { buildDefaultEvent, DEFAULT_COVER_URL, DEFAULT_LOGO_URL } from "./event-defaults";

async function withDb<T>(fn: () => Promise<T>): Promise<T> {
  if (isPostgresStorage()) await ensureDbReady();
  return fn();
}

export async function getActiveEvent(): Promise<ConfraEvent> {
  return withDb(() => (isPostgresStorage() ? pgGetActiveEvent() : jsonGetActiveEventFromFile()));
}

async function jsonGetActiveEventFromFile(): Promise<ConfraEvent> {
  const store = await jsonReadFullStore();
  return jsonGetActiveEvent(store);
}

export async function getEventById(id: string): Promise<ConfraEvent | null> {
  return withDb(async () => {
    if (isPostgresStorage()) return pgGetEventById(id);
    const store = await jsonReadFullStore();
    return store.events.find((e) => e.id === id) ?? null;
  });
}

export async function listEvents(): Promise<ConfraEvent[]> {
  return withDb(async () => {
    if (isPostgresStorage()) return pgListEvents();
    const store = await jsonReadFullStore();
    return [...store.events].sort((a, b) => b.ano - a.ano || b.createdAt.localeCompare(a.createdAt));
  });
}

export async function createEvent(input: {
  nome: string;
  subtitulo: string;
  ano: number;
  empresa: string;
}): Promise<ConfraEvent> {
  return withDb(async () => {
    if (isPostgresStorage()) return pgCreateEvent(input);
    const store = await jsonReadFullStore();
    const ev = buildDefaultEvent({
      id: randomUUID(),
      nome: input.nome,
      subtitulo: input.subtitulo,
      ano: input.ano,
      empresa: input.empresa,
      logoUrl: DEFAULT_LOGO_URL,
      coverUrl: DEFAULT_COVER_URL,
      isActive: false,
    });
    store.events.push(ev);
    store.displays[ev.id] = {
      eventId: ev.id,
      phase: "idle",
      prizeId: null,
      winnerId: null,
      countdownEndsAt: null,
      updatedAt: new Date().toISOString(),
    };
    await jsonWriteFullStoreExport(store);
    return ev;
  });
}

export async function updateEvent(
  id: string,
  patch: Partial<Pick<ConfraEvent, "nome" | "subtitulo" | "ano" | "empresa" | "logoUrl" | "coverUrl">>,
): Promise<ConfraEvent | null> {
  return withDb(async () => {
    if (isPostgresStorage()) return pgUpdateEvent(id, patch);
    const store = await jsonReadFullStore();
    const idx = store.events.findIndex((e) => e.id === id);
    if (idx < 0) return null;
    store.events[idx] = { ...store.events[idx], ...patch };
    await jsonWriteFullStoreExport(store);
    return store.events[idx];
  });
}

export async function activateEvent(id: string): Promise<void> {
  return withDb(async () => {
    if (isPostgresStorage()) {
      await pgActivateEvent(id);
      return;
    }
    const store = await jsonReadFullStore();
    store.events.forEach((e) => (e.isActive = e.id === id));
    if (!store.displays[id]) {
      store.displays[id] = {
        eventId: id,
        phase: "idle",
        prizeId: null,
        winnerId: null,
        countdownEndsAt: null,
        updatedAt: new Date().toISOString(),
      };
    }
    await jsonWriteFullStoreExport(store);
  });
}