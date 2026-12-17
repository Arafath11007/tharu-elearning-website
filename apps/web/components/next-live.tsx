"use client";

import type { ScheduleBlock } from "@/lib/api/client";
import { noBreak } from "@/lib/format";
import { describeSession, nextSession } from "@/lib/schedule";
import { useNow } from "@/lib/use-now";

/** Worked out in the browser, because the page may be older than the last session. */
export function NextLive({ schedule }: { schedule: ScheduleBlock[] }) {
  const now = useNow();
  const session = now === null ? null : nextSession(schedule, now);
  const text = session && now !== null ? describeSession(session, now) : null;
  return (
    <div className="next-live needs-js">
      {text ? (
        <>
          <p className="next-live-time"><span className="highlight">{noBreak(text.large)}</span></p>
          <p className="type-lead mt-3">{noBreak(text.below)}</p>
        </>
      ) : null}
    </div>
  );
}
