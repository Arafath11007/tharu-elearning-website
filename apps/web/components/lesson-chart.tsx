"use client";

import { type CSSProperties, useId, useState } from "react";
import type { Lesson } from "@/lib/api/client";
import { minutesAxis } from "@/lib/courses";
import { capitalise, duration, plural } from "@/lib/format";
import { openWeek } from "@/lib/open-week";

export type ChartWeek = {
  slug: string;
  number: number;
  title: string;
  lessons: Pick<Lesson, "kind" | "duration_minutes">[];
};

const KINDS = ["video", "exercise", "reading", "live"] as const;
const TARGET = 44;

const minutesIn = (week: ChartWeek) => week.lessons.reduce((sum, lesson) => sum + lesson.duration_minutes, 0);

/** The chart width, in rem, below which the narrowest week is less than 44 px wide. */
const smallest = (weeks: ChartWeek[], lessons: number, gap: number, axis: number) =>
  Math.ceil((TARGET * lessons) / Math.min(...weeks.map((week) => week.lessons.length)) + gap * (weeks.length - 1) + axis) / 16;

export function LessonChart({ weeks: all }: { weeks: ChartWeek[] }) {
  const id = useId();
  const [on, setOn] = useState<string | null>(null);
  const weeks = all.filter((week) => week.lessons.length > 0);
  const lessons = weeks.reduce((sum, week) => sum + week.lessons.length, 0);
  const longest = Math.max(...weeks.flatMap((week) => week.lessons.map((lesson) => lesson.duration_minutes)));
  const { step: minutes, top } = minutesAxis(longest);
  const steps = top / minutes;
  const columns = { gridTemplateColumns: weeks.map((week) => `minmax(0, ${week.lessons.length}fr)`).join(" ") };
  const busiest = weeks.reduce((best, week) => (minutesIn(week) > minutesIn(best) ? week : best));
  const shown = weeks.find((week) => week.slug === on);
  const facts = (week: ChartWeek) => `${plural(week.lessons.length, "lesson")}, ${duration(minutesIn(week))}`;

  const box = `lessons-${id.replace(/[^a-zA-Z0-9]/g, "")}`;
  const plain = `.${box} .week-button{display:none}.${box} .week-label{display:block}`;

  return (
    <div className="lessons-box" style={{ containerType: "inline-size" }}>
      {/* Week buttons turn into plain numbers when a finger could not hit them. */}
      <style>{`@container (width < ${smallest(weeks, lessons, 4, 52)}rem){${plain}}@media (width >= 48rem){@container (width < ${smallest(weeks, lessons, 8, 66)}rem){${plain}}}`}</style>
      <div className={`lessons ${box}`} style={{ "--max": top } as CSSProperties}>
        <div className="lesson-scale" aria-hidden="true">
          {Array.from({ length: steps }, (_, step) => (
            <span key={step} style={{ top: `${(step / steps) * 100}%` }}><i>{(steps - step) * minutes} min</i></span>
          ))}
        </div>
        <div className="lesson-weeks" style={columns} aria-hidden="true">
          {weeks.map((week) => (
            <div key={week.slug} className="lesson-week" data-on={on === week.slug ? "" : undefined}>
              {week.lessons.map((lesson, index) => (
                <span
                  key={index} className={`lesson-bar kind-${lesson.kind}`}
                  style={{ "--m": lesson.duration_minutes } as CSSProperties}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="week-buttons" style={columns}>
          {weeks.map((week) => (
            <div key={week.slug}>
              <a
                href={`#${week.slug}`}
                className="week-button"
                aria-label={`Week ${week.number}, ${facts(week)}`}
                onClick={(event) => {
                  event.preventDefault();
                  openWeek(week.slug);
                }}
                onMouseEnter={() => setOn(week.slug)}
                onMouseLeave={() => setOn(null)}
                onFocus={() => setOn(week.slug)}
                onBlur={() => setOn(null)}
              >
                <span><span className="hidden lg:inline">Week </span>{week.number}</span>
              </a>
              <span className="week-label"><span className="sr-only">Week </span>{week.number}</span>
            </div>
          ))}
        </div>
      </div>
      <ul className="type-small mt-4 flex flex-wrap gap-x-6 gap-y-2">
        {KINDS.filter((kind) => weeks.some((week) => week.lessons.some((lesson) => lesson.kind === kind))).map((kind) => (
          <li key={kind} className="flex items-center gap-2">
            <span className={`kind-key kind-${kind}`} aria-hidden="true" />
            {capitalise(kind)}
          </li>
        ))}
      </ul>
      <p className="tabular mt-3 min-h-13 md:min-h-7 lg:pr-40">
        {shown ? `Week ${shown.number}: ${shown.title}, ${facts(shown)}` : `Busiest week: week ${busiest.number}, ${duration(minutesIn(busiest))}.`}
      </p>
    </div>
  );
}
