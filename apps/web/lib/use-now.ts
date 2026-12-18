"use client";

import { useEffect, useState } from "react";

/** The time in the browser, checked every minute and when the visitor returns. `null` until then, because the page may be old. */
export function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const onVisible = () => {
      if (!document.hidden) tick();
    };
    tick();
    const timer = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return now;
}
