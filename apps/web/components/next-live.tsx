"use client";

import { useEffect, useState } from "react";
import type { ScheduleBlock } from "@/lib/api/client";
import { noBreak } from "@/lib/format";
import { describeSession, nextSession } from "@/lib/schedule";

/** Worked out in the browser, because the page may be older than the last session. */
export function NextLive({ schedule }: { schedule: ScheduleBlock[] }) {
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

  const session = now === null ? null : nextSession(schedule, now);
  const text = session && now !== null ? describeSession(session, now) : null;
  return (
    <div className="next-live needs-js">
      {text ? (
        <>
          <p className="next-live-time tabular"><span className="highlight">{noBreak(text.large)}</span></p>
          <p className="type-lead tabular mt-3">{noBreak(text.below)}</p>
        </>
      ) : null}
    </div>
  );
}
