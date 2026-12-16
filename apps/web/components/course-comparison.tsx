"use client";

import { AnimatePresence, LazyMotion, MotionConfig } from "motion/react";
import * as m from "motion/react-m";
import Link from "next/link";
import { type CSSProperties, useEffect, useState } from "react";
import type { CourseSummary } from "@/lib/api/client";
import {
  type Filters, type Pace, DELIVERY_LABEL, LEVEL_LABEL, MARKET_LABEL, PACES, matches, readQuery, weekScale, weeksToFinish, writeQuery,
} from "@/lib/courses";
import { duration, plural } from "@/lib/format";
import { Money } from "./money";
import { Segments } from "./segments";

const PACE_OPTIONS = [
  { value: null, label: "Suggested", name: "Suggested pace" },
  ...PACES.map((hours) => ({
    value: hours as Pace,
    label: hours, name: plural(hours, "hour"),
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
          <div className="mt-6 lg:col-start-7 lg:col-span-6 lg:mt-3">
            <div className="needs-js space-y-3">
              <Segments className="filter" legend="Market" name="market" options={MARKET_OPTIONS} value={market} onChange={(value) => change({ market: value })} />
              <Segments className="filter" legend="Level" name="level" options={LEVEL_OPTIONS} value={level} onChange={(value) => change({ level: value })} />
            </div>
            <div className="mt-4 flex min-h-12 items-center gap-6">
              <p className="tabular font-semibold">{plural(shown.length, "course")}</p>
              {market || level ? (
                <button type="button" className="text-button standalone" onClick={() => change({ market: null, level: null })}>
                  Clear filters
                </button>
              ) : null}
            </div>
          </div>
        </div>
        <p className="sr-only" aria-live="polite">{message}</p>

        <Segments
          className="pace needs-js" legend={<h2 className="type-section">How many hours a week do you have?</h2>}
          name="pace" options={PACE_OPTIONS} value={pace} onChange={(value) => change({ pace: value })}
        />

        {shown.length ? (
          <>
            <ul className="course-list">
              <AnimatePresence initial={false}>
                {shown.map((course) => (
                  <m.li key={course.slug} className="course-row" {...ROW_MOTION}>
                    <Course course={course} scale={scale} pace={pace} />
                  </m.li>
                ))}
              </AnimatePresence>
            </ul>
            <p className="read mt-6">Weeks count lesson time only. Practice on your own charts takes longer.</p>
          </>
        ) : (
          <div className="mt-6 border-y border-rule py-12">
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

type CourseProps = { course: CourseSummary; scale: number; pace: Pace };

function Course({ course, scale, pace }: CourseProps) {
  return (
    <>
      <div className="course-name">
        <h3 className="type-item">
          <Link href={`/courses/${course.slug}`} className="text-ink no-underline after:absolute after:inset-0 hover:text-ink hover:underline">
            {course.title}
          </Link>
        </h3>
        <p className="read mt-1">{course.summary}</p>
      </div>
      <TimeToFinish course={course} scale={scale} pace={pace} />
      <p className="course-price type-item">
        <span className="sr-only">Price </span><Money amount={course.price_amount} currency={course.price_currency} />
      </p>
      <dl className="course-answers">
        <div><dt>How you study</dt><dd>{DELIVERY_LABEL[course.delivery]}</dd></div>
        <div><dt>Level, market</dt><dd>{LEVEL_LABEL[course.level]}, <span className="inline-block">{MARKET_LABEL[course.market]}</span></dd></div>
        <div><dt>Before you start</dt><dd>{course.prerequisites}</dd></div>
      </dl>
    </>
  );
}

const STAGGER = 20;
const LONGEST_WAIT = 160;

function TimeToFinish({ course, scale, pace }: CourseProps) {
  const weeks = weeksToFinish(course, pace);
  const [steps, setSteps] = useState({ from: weeks, to: weeks });
  if (steps.to !== weeks) setSteps({ from: steps.to, to: weeks });
  const last = Math.min(steps.from, steps.to);

  return (
    <div className="course-weeks tabular" style={{ "--scale": scale, "--weeks": weeks } as CSSProperties}>
      <div className="cells">
        {Array.from({ length: scale }, (_, index) => (
          <span
            key={index} className="cell" aria-hidden="true" data-on={index < weeks ? "" : undefined}
            style={{ "--i": index, "--wait": `${Math.min(LONGEST_WAIT, Math.max(0, index - last) * STAGGER)}ms` } as CSSProperties}
          />
        ))}
        <span className="cells-answer">{plural(weeks, "week")}</span>
      </div>
      <p className="type-small">{duration(course.total_minutes)} in {plural(course.lesson_count, "lesson")}</p>
      {course.delivery === "live" ? <p className="type-small">Set dates</p> : null}
      {course.delivery === "recorded_with_live" ? <p className="type-small">Live sessions keep their own times</p> : null}
    </div>
  );
}
