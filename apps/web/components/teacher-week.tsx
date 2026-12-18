import Link from "next/link";
import type { CSSProperties } from "react";
import type { Profile, ScheduleBlock } from "@/lib/api/client";
import { noBreak } from "@/lib/format";
import { WEEKDAYS, dayItems, isLive, nextDate, weeklyLine } from "@/lib/schedule";
import { weekGrid } from "@/lib/week";
import { NextLive } from "./next-live";
import { NewYorkNote, WeekGrid } from "./week-grid";

const KEY = [["trading", "His own trading"], ["other", "Preparation and review"], ["live", "Live with students"]];
const ASK = <Link href="/contact">Ask a question</Link>;

/** The ground turns from day to night at 6 pm, at the same place as the grid on it. */
export function TeacherWeek({ name, schedule, renderedAt }: Pick<Profile, "name" | "schedule"> & { renderedAt: number }) {
  const live = schedule.filter(isLive);
  const real = live.filter((block) => !block.is_placeholder);
  const example = schedule.some((block) => block.is_placeholder);
  const title = !schedule.length ? "Market hours in India time" : real.length ? `When you can reach ${name} live` : `${name}'s week`;

  return (
    <section id="week" className="his-week" aria-labelledby="week-title" style={{ "--six": +(weekGrid(schedule, renderedAt).cut / 100).toFixed(4) } as CSSProperties}>
      <div className="week-head page">
        <h2 id="week-title" className="type-display">{title}</h2>
        <div>
          {real.length ? (
            <><NextLive schedule={real} /><p>Every week: {noBreak(weeklyLine(real))}.</p></>
          ) : !schedule.length ? (
            <p>{name}&apos;s own hours are not published yet. {ASK} and he replies by email.</p>
          ) : live.length ? (
            <p>Live hours are not set yet. The week below shows example hours only. {ASK} and {name} replies by email.</p>
          ) : (
            <p>No live hours are listed. {ASK} and {name} replies by email.</p>
          )}
        </div>
      </div>
      <div className="week-drawing page">
        {example ? <p className="week-tag">Example hours</p> : null}
        <WeekGrid schedule={schedule} renderedAt={renderedAt} />
      </div>
      <div className="week-foot page">
        <div>
          {schedule.length ? (
            <p className="key" aria-hidden="true">{KEY.map(([kind, label]) => <span key={kind}><i data-kind={kind} />{label}</span>)}</p>
          ) : null}
          <details>
            <summary className="text-button standalone">Read the whole week as text</summary>
            <WeekAsText schedule={schedule} renderedAt={renderedAt} />
          </details>
        </div>
        <div>
          {schedule.length ? <p>Live sessions are for students on a course that includes them. Not a student yet? {ASK}</p> : null}
          <p className="type-small mt-3">
            The shaded hours are the regular market sessions, Monday to Friday. Exchange holidays and special sessions are not shown. All times are
            Indian time (IST).
          </p>
          <p className="type-small mt-3"><NewYorkNote renderedAt={renderedAt} /></p>
        </div>
      </div>
    </section>
  );
}

/** Every day in words. It works without JavaScript. */
function WeekAsText({ schedule, renderedAt }: { schedule: ScheduleBlock[]; renderedAt: number }) {
  return (
    <ul>
      {WEEKDAYS.map((day, index) => {
        const items = dayItems(schedule, nextDate(index + 1, renderedAt));
        return (
          <li key={day}>
            <b>{day}</b>
            {index > 4 ? <p>Indian and US markets are closed on {day}.</p> : null}
            {items.map((item) => <p key={item.id}>{item.name}, {noBreak(item.time)}</p>)}
            {schedule.length && !items.some((item) => item.lane === "rajesh") ? <p>No hours listed for {day}.</p> : null}
          </li>
        );
      })}
    </ul>
  );
}
