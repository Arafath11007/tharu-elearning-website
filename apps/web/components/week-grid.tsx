"use client";

import type { CSSProperties } from "react";
import type { ScheduleBlock } from "@/lib/api/client";
import { clock } from "@/lib/format";
import { newYorkNote, dateIn, IST } from "@/lib/schedule";
import { useNow } from "@/lib/use-now";
import { weekGrid } from "@/lib/week";
import { percent } from "./candle-chart";

type Props = { schedule: ScheduleBlock[]; renderedAt: number };

const at = ({ left, width }: { left: number; width: number }): CSSProperties => ({ left: percent(left), width: percent(width) });

/** A drawing only. "Read the whole week as text" below it says everything in words. */
export function WeekGrid({ schedule, renderedAt }: Props) {
  const { rows, sessions, hours } = weekGrid(schedule, useNow() ?? renderedAt);
  return (
    <div className="week-grid" aria-hidden="true">
      <div className="week-hours">
        {hours.map(({ minute, left, night }) => <span key={minute} data-night={night ? "" : undefined} style={{ left: percent(left) }}>{clock(minute)}</span>)}
      </div>
      {sessions.map((session) => <div key={String(session.night)} className="week-session" data-night={session.night ? "" : undefined} style={at(session)} />)}
      {rows.map(({ name, blocks }) => (
        <div key={name} className="week-row">
          <b>{name.slice(0, 3)}<span className="hidden md:inline">{name.slice(3)}</span></b>
          {blocks.map((block) => (
            <i key={block.slug} data-kind={block.live ? "live" : block.kind === "trading" ? "trading" : "other"} data-night={block.night ? "" : undefined} style={at(block)}>
              <span>{block.live ? "Live" : block.kind === "trading" ? "Trading" : ""}</span>
            </i>
          ))}
        </div>
      ))}
    </div>
  );
}

export function NewYorkNote({ renderedAt }: { renderedAt: number }) {
  return newYorkNote(dateIn(useNow() ?? renderedAt, IST));
}
