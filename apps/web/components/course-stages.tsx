import type { CSSProperties } from "react";
import type { Profile } from "@/lib/api/client";
import { DAY_WIDTH, candlePaths, priceTop } from "@/lib/chart";
import { COURSE_AXIS, COURSE_LINE } from "@/lib/lines";
import { percent } from "./candle-chart";

type View = { from: number; to: number; max: number; min: number };
const WHOLE: View = { from: 0, to: COURSE_LINE.length, ...COURSE_AXIS };
/**
 * Where each step meets the line. `drop` (rem) hangs its text below the lowest price above it. On a small screen each
 * step has its own piece of the line. With any other number of steps in the admin, every screen uses the pieces.
 */
const STEPS: { drop: number; piece: View }[] = [
  { drop: 2.2, piece: { from: 0, to: 24, max: 77.8, min: 61.5 } },
  { drop: 9.3, piece: { from: 26, to: 50, max: 70.6, min: 36.7 } },
  { drop: 13.1, piece: { from: 46, to: 66, max: 60.8, min: 36 } },
  { drop: 8, piece: { from: 64, to: 84, max: 66.8, min: 48.3 } },
];
/** In days from the left, and prices */
const COVERED = { from: 40, to: 48 };
const STOP = { from: 31, to: 49, price: 48 };
const QUESTION = { day: 73.5, price: 59.5 };

export function CourseStages({ steps }: { steps: Profile["class_steps"] }) {
  if (!steps.length) return null;
  const { wicks, rising, falling } = candlePaths(COURSE_LINE, COURSE_AXIS);
  return (
    <section className="page band stages" data-line={steps.length === STEPS.length ? "" : undefined} aria-labelledby="stages-title">
      <h2 id="stages-title" className="type-display">How a course works</h2>
      <div className="stage-line" aria-hidden="true">
        <svg className="absolute" width="0" height="0" focusable="false">
          <defs>
            <g id="course-line">
              <path className="shape-wicks" d={wicks} /><path className="shape-rising" d={rising} /><path className="shape-falling" d={falling} />
            </g>
          </defs>
        </svg>
        <Line view={WHOLE} covered stop end question />
        <div className="stage-wipe" />
      </div>
      <ol>
        {steps.map((step, index) => (
          <li key={step.title} style={{ "--n": index, "--drop": `${STEPS[index]?.drop ?? 2}rem` } as CSSProperties}>
            {STEPS[index] ? (
              <div className="stage-piece" aria-hidden="true">
                <Line view={STEPS[index].piece} covered={index === 1} stop={index === 1 || index === 2} end={index === 2} question={index === 3} />
              </div>
            ) : null}
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

type LineProps = { view: View; covered?: boolean; stop?: boolean; end?: boolean; question?: boolean };

function Line({ view, covered, stop, end, question }: LineProps) {
  const left = (day: number) => percent(((day - view.from) / (view.to - view.from)) * 100);
  const across = (from: number, to: number) => {
    const start = Math.max(from, view.from);
    return { left: left(start), width: percent(((Math.min(to, view.to) - start) / (view.to - view.from)) * 100) };
  };
  const top = (price: number) => percent(priceTop(view, price));
  const box = [view.from * DAY_WIDTH, priceTop(COURSE_AXIS, view.max) * 10, (view.to - view.from) * DAY_WIDTH, (priceTop(COURSE_AXIS, view.min) - priceTop(COURSE_AXIS, view.max)) * 10];
  return (
    <>
      <svg className="candles" viewBox={box.map((value) => +value.toFixed(1)).join(" ")} preserveAspectRatio="none" focusable="false"><use href="#course-line" /></svg>
      {covered ? <div className="stage-cover" style={across(COVERED.from, COVERED.to)} /> : null}
      {stop ? <div className="mark-line mark-stop" style={{ ...across(STOP.from, STOP.to), top: top(STOP.price) }} /> : null}
      {end ? <div className="mark-end" style={{ left: left(STOP.to - 0.5), top: top(STOP.price) }} /> : null}
      {question ? <div className="stage-question" style={{ left: left(QUESTION.day), top: top(QUESTION.price) }}><span>?</span></div> : null}
    </>
  );
}
