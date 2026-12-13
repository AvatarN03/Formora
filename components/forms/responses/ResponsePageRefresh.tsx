"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const REFRESH_INTERVAL_MS = 5 * 60 * 1000;
const VISIBILITY_REFRESH_COOLDOWN_MS = 60 * 1000;

export default function ResponsePageRefresh() {
  const router = useRouter();

  useEffect(() => {
    let lastRefreshAt = Date.now();

    const triggerRefresh = (force = false) => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (!force && now - lastRefreshAt < VISIBILITY_REFRESH_COOLDOWN_MS) {
        return;
      }
      lastRefreshAt = now;
      router.refresh();
    };

    const interval = window.setInterval(() => triggerRefresh(true), REFRESH_INTERVAL_MS);
    const handleVisibilityChange = () => triggerRefresh(false);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [router]);

  return null;
}
