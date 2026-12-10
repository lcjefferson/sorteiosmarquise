"use client";

import { useEffect, useState } from "react";
import type { PublicBranding } from "@/lib/types";
import { buildDefaultEvent } from "@/lib/event-defaults";
import { toPublicBranding } from "@/lib/branding";

const fallback = toPublicBranding(buildDefaultEvent({ id: "default" }));

export function useEventBranding() {
  const [branding, setBranding] = useState<PublicBranding>(fallback);

  useEffect(() => {
    fetch("/api/events/active")
      .then((r) => (r.ok ? r.json() : fallback))
      .then((j: PublicBranding) => setBranding(j))
      .catch(() => setBranding(fallback));
  }, []);

  return branding;
}