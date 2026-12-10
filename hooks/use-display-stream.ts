"use client";

import { useEffect, useState } from "react";
import type { PublicDisplayPayload } from "@/lib/types";
import { buildDefaultEvent } from "@/lib/event-defaults";
import { toPublicBranding } from "@/lib/branding";

const empty: PublicDisplayPayload = {
  phase: "idle",
  countdownSeconds: 0,
  prize: null,
  winner: null,
  participantCount: 0,
  eligibleCount: 0,
  branding: toPublicBranding(buildDefaultEvent({ id: "default" })),
};

export function useDisplayStream() {
  const [data, setData] = useState<PublicDisplayPayload>(empty);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const es = new EventSource("/api/display/stream");
    es.onopen = () => setConnected(true);
    es.onmessage = (ev) => {
      try {
        setData(JSON.parse(ev.data) as PublicDisplayPayload);
      } catch {
        /* ignore */
      }
    };
    es.onerror = () => setConnected(false);
    return () => es.close();
  }, []);

  return { data, connected };
}