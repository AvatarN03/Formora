"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const DEFAULT_REFRESH_INTERVAL_MS = 5 * 60 * 1000;
const DEFAULT_VISIBILITY_COOLDOWN_MS = 60 * 1000;

interface AutoRefreshProps {
  intervalMs?: number;
  cooldownMs?: number;
}

export function AutoRefresh({
  intervalMs = DEFAULT_REFRESH_INTERVAL_MS,
  cooldownMs = DEFAULT_VISIBILITY_COOLDOWN_MS,
}: AutoRefreshProps) {
  const router = useRouter();

  useEffect(() => {
    let lastRefreshAt = Date.now();

    const triggerRefresh = (force = false) => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (!force && now - lastRefreshAt < cooldownMs) {
        return;
      }
      lastRefreshAt = now;
      router.refresh();
    };

    const interval = window.setInterval(() => triggerRefresh(true), intervalMs);
    const handleVisibilityChange = () => triggerRefresh(false);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [router, intervalMs, cooldownMs]);

  return null;
}
