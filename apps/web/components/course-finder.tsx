"use client";

import Link from "next/link";
import { type CSSProperties, type ReactNode, useLayoutEffect, useState } from "react";
import type { CourseSummary } from "@/lib/api/client";
import {
  type Filters, type Pace, DELIVERY_LABEL, LEVEL_LABEL, MARKET_LABEL, PACES, marketGrounds, matches, readQuery, suggestedPace, weekBlocks,
  writeQuery,
} from "@/lib/courses";
import { plural } from "@/lib/format";
import { Money } from "./money";

export type FoundCourse = Omit<CourseSummary, "format" | "lesson_count"> & { weeks: number[] };

const PACE_OPTIONS = [{ value: null as Pace, label: "Suggested", name: "Suggested pace" }, ...PACES.map((hours) => ({ value: hours as Pace, label: hours, name: plural(hours, "hour") }))];
const MARKET_OPTIONS = [{ value: null, label: "All" }, { value: "india", label: "India" }, { value: "us", label: "US" }] as const;
const LEVEL_OPTIONS = [{ value: null, label: "All" }, { value: "beginner", label: "Beginner" }, { value: "intermediate", label: "Intermediate" }] as const;
const NONE: Filters & { pace: Pace } = { market: null, level: null, pace: null };

export function CourseFinder({ courses, heading, lead }: { courses: FoundCourse[]; heading: ReactNode; lead: string }) {
  const [choice, setChoice] = useState(NONE);
  const [announced, setAnnounced] = useState("");
  const { market, level, pace } = choice;
  const shown = courses.filter((course) => matches(course, choice));

  // The page is static, so the shared link is read once it is in the browser.
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChoice(readQuery(location.search));
    delete document.documentElement.dataset.filtered;
  }, []);

  function change(part: Partial<typeof NONE>) {
    const next = { ...choice, ...part };
    setChoice(next);
    history.replaceState(history.state, "", `${location.pathname}${writeQuery(next)}${location.hash}`);
    const now = courses.filter((course) => matches(course, next));
    setAnnounced("pace" in part
      ? `${next.pace ? `At ${plural(next.pace, "hour")} a week` : "At the suggested pace"}: ${now.map((course) => `${course.title} ${plural(weekBlocks(course, next.pace).length || course.duration_weeks, "week")}`).join(", ")}`
      : plural(now.length, "course"));
  }

  function clear() {
    change({ market: null, level: null });
    // The button that was pressed goes away.
    document.querySelector<HTMLElement>("[name=market]")?.focus();
  }

  return (
    <>
      <section className="duo finder-head" data-head="">
        <div className={market === "us" ? "on-ink night-head" : "on-turmeric"}>{heading}</div>
        <div className={market === "india" ? "on-turmeric" : "on-ink"}><p className="type-lead max-w-[32em]">{lead}</p></div>
      </section>

      <div className="finder page needs-js">
        <Choice legend="Market" name="market" options={MARKET_OPTIONS} value={market} onChange={(value) => change({ market: value })} />
        <Choice legend="Level" name="level" options={LEVEL_OPTIONS} value={level} onChange={(value) => change({ level: value })} />
        <Choice legend="How many hours a week do you have?" name="hours" options={PACE_OPTIONS} value={pace} onChange={(value) => change({ pace: value })} />
        <div className="finder-count">
          <p>{plural(shown.length, "course")}</p>
          {/* Keeps its place, so the filters beside it do not move. */}
          <button type="button" className="text-button standalone" style={{ visibility: market || level ? undefined : "hidden" }} onClick={clear}>Clear filters</button>
        </div>
        {/* Always there, so the list does not move when the first choice is made. */}
        <p className="finder-note">
          {shown.length && (market || level) ? "Courses for both markets or all levels are included. " : null}
          {pace ? "Weeks count lesson time only. Practice on your own charts takes longer." : null}
        </p>
        <p className="sr-only" role="status">{announced}</p>
      </div>

      {shown.length ? (
        <ul className="course-list">{shown.map((course) => <li key={course.slug}><CourseBand course={course} pace={pace} /></li>)}</ul>
      ) : (
        <section className="page band border-b-[1.5px] border-ink">
          <h2 className="type-display">No course fits both choices.</h2>
          <p className="mt-4">Try another level, or ask Rajesh where to start.</p>
          <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
            <button type="button" className="button" onClick={clear}>Clear filters</button>
            <Link href="/contact" className="standalone">Ask a question</Link>
          </p>
        </section>
      )}
    </>
  );
}

type ChoiceProps<T> = { legend: string; name: string; options: readonly { value: T; label: ReactNode; name?: string }[]; value: T; onChange: (value: T) => void };

/** A native radio group, so arrow keys work without any code. */
function Choice<T extends string | number | null>({ legend, name, options, value, onChange }: ChoiceProps<T>) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className="switch">
        {options.map((option) => (
          <label key={String(option.value)}>
            <input
              type="radio" name={name} value={option.value ?? ""} aria-label={option.name}
              checked={value === option.value} onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** One slot is one week, and its full height is four hours. */
const SLOTS = 11;
const FULL = 240;

function CourseBand({ course, pace }: { course: FoundCourse; pace: Pace }) {
  const grounds = marketGrounds(course.market);
  const blocks = weekBlocks(course, pace);
  const paced = pace && blocks.length && course.delivery !== "live";
  const more = blocks.length - SLOTS;
  return (
    <article className="course-band duo" data-market={course.market}>
      <div className={grounds.left}>
        <p className="mb-3 font-semibold max-lg:mb-1">{MARKET_LABEL[course.market]}</p>
        <h2><Link href={`/courses/${course.slug}`}>{course.title}</Link></h2>
        <p className="mt-4 max-w-[32em] max-lg:mt-2">{course.summary}</p>
        <div className="course-buy">
          <p><span className="figure text-[2.5rem] leading-none"><Money amount={course.price_amount} currency={course.price_currency} /></span> for the full course</p>
          <Link href={`/courses/${course.slug}`} className="button">See the course<span className="sr-only">: {course.title}</span></Link>
        </div>
      </div>
      <div className={grounds.right}>
        <div className="course-time" aria-hidden="true">
          {Array.from({ length: SLOTS }, (_, index) => <i key={index} style={{ "--h": +Math.min(1, (blocks[index] ?? 0) / FULL).toFixed(4) } as CSSProperties} />)}
        </div>
        <p className="course-pace">
          <b>
            {paced ? `${plural(blocks.length, "week")} at ${plural(pace, "hour")} a week` : suggestedPace(course)}
            {more > 0 ? <span className="sr-only">. The drawing shows the first {SLOTS}</span> : null}
          </b>
          {more > 0 ? <span aria-hidden="true">and {plural(more, "more week")}</span> : null}
          {course.delivery === "recorded_with_live" ? <span>Live sessions keep their own times</span> : null}
        </p>
        <dl className="facts">
          <div><dt>Level</dt><dd>{LEVEL_LABEL[course.level]}</dd></div>
          <div><dt>How you study</dt><dd>{DELIVERY_LABEL[course.delivery]}</dd></div>
          <div className="wide"><dt>Before you start</dt><dd>{course.prerequisites}</dd></div>
        </dl>
      </div>
    </article>
  );
}
