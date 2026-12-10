import { randomUUID } from "crypto";
import type { ConfraEvent, Store } from "./types";
import { buildDefaultEvent, DEFAULT_COVER_URL, DEFAULT_LOGO_URL } from "./event-defaults";

export function jsonEnsureEvents(store: Store): ConfraEvent {
  if (!store.events) store.events = [];
  if (!store.displays) store.displays = {};

  if (store.events.length === 0) {
    const ev = buildDefaultEvent({
      id: randomUUID(),
      logoUrl: DEFAULT_LOGO_URL,
      coverUrl: DEFAULT_COVER_URL,
      isActive: true,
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
    return ev;
  }

  let active = store.events.find((e) => e.isActive);
  if (!active) {
    store.events.forEach((e) => (e.isActive = false));
    store.events[0].isActive = true;
    active = store.events[0];
  }
  if (!store.displays[active.id]) {
    store.displays[active.id] = {
      eventId: active.id,
      phase: "idle",
      prizeId: null,
      winnerId: null,
      countdownEndsAt: null,
      updatedAt: new Date().toISOString(),
    };
  }
  return active;
}

export function jsonGetActiveEvent(store: Store): ConfraEvent {
  return jsonEnsureEvents(store);
}

export function jsonMigrateLegacyStore(store: Store & { display?: unknown }): Store {
  const s = store as Store & {
    display?: import("./types").DisplayState;
    participants?: Array<{ eventId?: string }>;
    prizes?: Array<{ eventId?: string }>;
  };

  if (!s.events) s.events = [];
  if (!s.displays) {
    s.displays = {};
    if (s.display && "phase" in s.display) {
      const active = jsonEnsureEvents(s);
      s.displays[active.id] = {
        eventId: active.id,
        phase: s.display.phase,
        prizeId: s.display.prizeId,
        winnerId: s.display.winnerId,
        countdownEndsAt: s.display.countdownEndsAt,
        updatedAt: s.display.updatedAt,
      };
      delete (s as { display?: unknown }).display;
    }
  }

  const active = jsonEnsureEvents(s);
  for (const p of s.participants ?? []) {
    if (!p.eventId) p.eventId = active.id;
    const row = p as { cpf?: string };
    if (!row.cpf?.trim()) row.cpf = "—";
  }
  for (const p of s.prizes ?? []) {
    if (!p.eventId) p.eventId = active.id;
  }

  return s;
}