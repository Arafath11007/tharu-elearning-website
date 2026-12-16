"use client";

import { AnimatePresence, LazyMotion, MotionConfig } from "motion/react";
import * as m from "motion/react-m";
import Link from "next/link";
import { type CSSProperties, useEffect, useState } from "react";
import type { CourseSummary } from "@/lib/api/client";
import {
  type Filters, type Pace, DELIVERY_LABEL, LEVEL_LABEL, MARKET_LABEL, PACES, cellPitch, matches, readQuery, weekScale, weeksToFinish, writeQuery,
} from "@/lib/courses";
import { duration, plural } from "@/lib/format";
import { Money } from "./money";
import { Segments } from "./segments";

const PACE_OPTIONS = [
  { value: null, label: "Suggested pace" },
  ...PACES.map((hours) => ({
    value: hours as Pace,
    label: <span>{hours} <span className="md:hidden" aria-hidden="true">h</span><span className="max-md:sr-only">{hours === 1 ? "hour" : "hours"}</span></span>,
  })),
];
const MARKET_OPTIONS = [
  { value: null, label: "All" }, { value: "india", label: "India" }, { value: "us", label: "US" },
] as const;
const LEVEL_OPTIONS = [
  { value: null, label: "All" }, { value: "beginner", label: "Beginner" }, { value: "intermediate", label: "Intermediate" },
] as const;

const NONE: Filters & { pace: Pace } = { market: null, level: null, pace: null };
const loadFeatures = () => import("@/lib/motion-features").then((module) => module.default);
const ROW_MOTION = {
  layout: "position",
  initial: { opacity: 0 },
  animate: { opacity: 1 },
} as const;

export function CourseComparison({ courses, heading }: { courses: CourseSummary[]; heading: React.ReactNode }) {
  const [choice, setChoice] = useState(NONE);
  const [message, setMessage] = useState("");
  const { market, level, pace } = choice;
  const shown = courses.filter((course) => matches(course, choice));
  const scale = weekScale(courses);

  // The page is static, so the shared link is read once it is in the browser.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChoice(readQuery(location.search));
  }, []);

  function change(part: Partial<typeof NONE>) {
    const next = { ...choice, ...part };
    setChoice(next);
    history.replaceState(history.state, "", `${location.pathname}${writeQuery(next)}${location.hash}`);
    const now = courses.filter((course) => matches(course, next));
    if ("pace" in part) {
      const speed = next.pace ? `At ${plural(next.pace, "hour")} a week` : "At the suggested pace";
      setMessage(`${speed}: ${now.map((course) => `${course.title} ${plural(weeksToFinish(course, next.pace), "week")}`).join(", ")}`);
    } else {
      setMessage(plural(now.length, "course"));
    }
  }

  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}>
        <div className="cols">
          <div className="lg:col-span-5">{heading}</div>
          <div className="needs-js mt-8 flex flex-wrap gap-x-8 gap-y-5 lg:col-start-6 lg:col-span-7 lg:mt-3">
            <Segments className="pace-control" legend="Time you have each week" name="pace" options={PACE_OPTIONS} value={pace} onChange={(value) => change({ pace: value })} />
            <Segments legend="Market" name="market" options={MARKET_OPTIONS} value={market} onChange={(value) => change({ market: value })} />
            <Segments legend="Level" name="level" options={LEVEL_OPTIONS} value={level} onChange={(value) => change({ level: value })} />
          </div>
        </div>
        <p className="sr-only" aria-live="polite">{message}</p>

        <div className="before-list flex min-h-12 items-center gap-6">
          <p className="tabular font-semibold">{plural(shown.length, "course")}</p>
          {market || level ? (
            <button type="button" className="text-button standalone" onClick={() => change({ market: null, level: null })}>
              Clear filters
            </button>
          ) : null}
        </div>

        {shown.length ? (
          <>
            <Table courses={shown} scale={scale} pace={pace} />
            <List courses={shown} scale={scale} pace={pace} />
            <p className="read mt-6">Weeks count lesson time only. Practice on your own charts takes longer.</p>
          </>
        ) : (
          <div className="border-y border-rule py-12">
            <h2 className="type-item">No course matches both choices.</h2>
            <p className="mt-2">Try a different level, or ask Rajesh what he would suggest.</p>
            <p className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
              <button type="button" className="button" onClick={() => change({ market: null, level: null })}>Clear filters</button>
              <Link href="/contact" className="standalone">Ask a question</Link>
            </p>
          </div>
        )}
      </MotionConfig>
    </LazyMotion>
  );
}

type ListProps = { courses: CourseSummary[]; scale: number; pace: Pace };

/** Widths at 1248, then shares for a narrow table, where each cell is slimmer too. */
const COLUMNS = [[320, 22], [372, 31], [156, 12.5], [128, 12.5], [152, 12], [120, 10]];
/** Room for the cells where the result, such as "11 weeks", must fit beside them. */
const NARROW = 200;
const TIGHT = 170;

function Table({ courses, scale, pace }: ListProps) {
  const pitch = cellPitch(scale, 288);
  const pitches = { "--pitch-wide": pitch, "--pitch-tight": Math.min(pitch, Math.floor(TIGHT / scale)) } as CSSProperties;
  return (
    <table className="courses-table" style={pitches}>
      <caption className="sr-only">Courses compared by time to finish, study type, level, market, prerequisites and price</caption>
      <colgroup>
        {COLUMNS.map(([width, share]) => (
          <col key={width} style={{ "--wide": `${(width / 1248) * 100}%`, "--tight": `${share}%` } as CSSProperties} />
        ))}
      </colgroup>
      <thead>
        <tr>
          <th scope="col">Course</th>
          <th scope="col">
            Time to finish
            <span className="week-ticks tabular" aria-hidden="true">
              {Array.from({ length: Math.floor(scale / 2) }, (_, index) => (
                <span key={index} style={{ "--i": index * 2 + 1.5 } as CSSProperties}>{index * 2 + 2}</span>
              ))}
            </span>
          </th>
          <th scope="col">How you study</th>
          <th scope="col">Level, market</th>
          <th scope="col">Before you start</th>
          <th scope="col" className="text-right">Price</th>
        </tr>
      </thead>
      <tbody>
        <AnimatePresence initial={false}>
          {courses.map((course) => (
            <m.tr key={course.slug} className="course-row" {...ROW_MOTION}>
              <th scope="row">
                <CourseLink course={course} />
                <span className="mt-1 block">{course.summary}</span>
              </th>
              <td><TimeToFinish course={course} scale={scale} pace={pace} /></td>
              <td>{DELIVERY_LABEL[course.delivery]}</td>
              <td>{LEVEL_LABEL[course.level]}<br />{MARKET_LABEL[course.market]}</td>
              <td>{course.prerequisites}</td>
              <td className="text-right"><span className="type-item"><Money amount={course.price_amount} currency={course.price_currency} /></span></td>
            </m.tr>
          ))}
        </AnimatePresence>
      </tbody>
    </table>
  );
}

function List({ courses, scale, pace }: ListProps) {
  const pitch = Math.min(24, Math.floor(NARROW / scale));
  return (
    <ul className="lg:hidden">
      <AnimatePresence initial={false}>
        {courses.map((course) => (
          <m.li key={course.slug} className="course-row border-t border-rule py-6 last:border-b" {...ROW_MOTION}>
            <h2><CourseLink course={course} /></h2>
            <p className="read mt-1">{course.summary}</p>
            <div className="mt-5" style={{ "--pitch": pitch } as CSSProperties}><TimeToFinish course={course} scale={scale} pace={pace} /></div>
            <dl className="course-facts mt-4">
              <div><dt>How you study</dt><dd>{DELIVERY_LABEL[course.delivery]}</dd></div>
              <div><dt>Level</dt><dd>{LEVEL_LABEL[course.level]}</dd></div>
              <div><dt>Market</dt><dd>{MARKET_LABEL[course.market]}</dd></div>
              <div><dt>Price</dt><dd><Money amount={course.price_amount} currency={course.price_currency} /></dd></div>
              <div className="md:col-span-2"><dt>Before you start</dt><dd>{course.prerequisites}</dd></div>
            </dl>
          </m.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

function CourseLink({ course }: { course: CourseSummary }) {
  return (
    <Link href={`/courses/${course.slug}`} className="type-item text-ink no-underline after:absolute after:inset-0 hover:text-ink hover:underline">
      {course.title}
    </Link>
  );
}

const STAGGER = 20;
const LONGEST_WAIT = 160;

function TimeToFinish({ course, scale, pace }: { course: CourseSummary; scale: number; pace: Pace }) {
  const weeks = weeksToFinish(course, pace);
  const [steps, setSteps] = useState({ from: weeks, to: weeks });
  if (steps.to !== weeks) setSteps({ from: steps.to, to: weeks });
  const last = Math.min(steps.from, steps.to);

  return (
    <div className="tabular">
      <div className="cells" style={{ "--weeks": weeks } as CSSProperties}>
        {Array.from({ length: scale }, (_, index) => (
          <span
            key={index} className="cell" aria-hidden="true" data-on={index < weeks ? "" : undefined}
            style={{ "--i": index, "--wait": `${Math.min(LONGEST_WAIT, Math.max(0, index - last) * STAGGER)}ms` } as CSSProperties}
          />
        ))}
        <span className="cells-result type-item">{plural(weeks, "week")}</span>
      </div>
      <p className="type-small mt-2">{duration(course.total_minutes)} in {plural(course.lesson_count, "lesson")}</p>
      {course.delivery === "live" ? <p className="type-small">Set dates</p> : null}
      {course.delivery === "recorded_with_live" ? <p className="type-small">Live sessions keep their own times</p> : null}
    </div>
  );
}
