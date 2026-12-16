"use client";

import { type KeyboardEvent, type PointerEvent, useEffect, useId, useRef, useState } from "react";
import {
  type ExampleKey, DAYS, EVENT_NAMES, EXAMPLES, FRAMES, SMALL_PRINT, eventDays, latestEvent, markers,
} from "@/lib/chart";
import { money } from "@/lib/format";
import { Chart } from "./chart";
import { Disclosure } from "./disclosure";
import { Money } from "./money";

const INTRO_MS = 1480;
const LEAVE_MS = 120;
const MARGIN_X = 954;
const SLOT_HEIGHT = 168;

/** The drawing-in runs once for each full page load. */
let introDone = false;

export function ChartReplay() {
  const id = useId();
  const [key, setKey] = useState<ExampleKey>("india");
  const [shown, setShown] = useState<ExampleKey>("india");
  const [day, setDay] = useState(DAYS);
  const [intro, setIntro] = useState(!introDone);
  // Leader lines draw in only when the visitor changes the active note.
  const [touched, setTouched] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const press = useRef<{ x: number; dragging: boolean } | null>(null);
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);

  const example = EXAMPLES[shown];
  const days = eventDays(example);
  const active = latestEvent(example, day);
  const close = example.candles[day - 1][3];
  const event = days.indexOf(day);

  useEffect(() => {
    introDone = true;
    const timer = setTimeout(() => setIntro(false), INTRO_MS);
    return () => {
      clearTimeout(timer);
      clearTimeout(leaving.current);
    };
  }, []);

  function touch() {
    setIntro(false);
    setTouched(true);
  }

  function go(to: number) {
    touch();
    setDay(Math.min(DAYS, Math.max(1, to)));
  }

  function choose(next: ExampleKey) {
    touch();
    setKey(next);
    setAnnouncement("");
    clearTimeout(leaving.current);
    const swap = () => {
      setShown(next);
      setDay(DAYS);
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) swap();
    else leaving.current = setTimeout(swap, LEAVE_MS);
  }

  function jump(index: number) {
    go(days[index]);
    setAnnouncement(`${EVENT_NAMES[index]}, day ${days[index]}. ${example.notes[index]}`);
  }

  function onSliderKey(e: KeyboardEvent) {
    if (e.key !== "PageUp" && e.key !== "PageDown") return;
    e.preventDefault();
    const to = e.key === "PageUp" ? days.find((d) => d > day) : days.findLast((d) => d < day);
    if (to) go(to);
  }

  const dayAt = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return Math.ceil(((e.clientX - box.left) / box.width) * DAYS);
  };

  const plot = {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (e.button !== 0) return;
      const mouse = e.pointerType === "mouse";
      press.current = { x: e.clientX, dragging: mouse };
      if (mouse) {
        e.currentTarget.setPointerCapture(e.pointerId);
        go(dayAt(e));
      }
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const start = press.current;
      if (!start) return;
      // A finger may still be about to scroll the page until it has moved 6 px sideways.
      if (!start.dragging && Math.abs(e.clientX - start.x) > 6) {
        start.dragging = true;
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      if (start.dragging) go(dayAt(e));
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      if (press.current && !press.current.dragging) go(dayAt(e));
      press.current = null;
    },
    onPointerCancel() {
      press.current = null;
    },
  };

  const marker = active < 0 ? null : markers(FRAMES.wide, example)[active];
  const slotY = active * SLOT_HEIGHT + 22;

  return (
    <figure className="replay" aria-labelledby={`${id}title`}>
      <div className="replay-head cols">
        <fieldset className="needs-js lg:col-start-9 xl:col-start-10 lg:row-start-1 lg:self-end">
          <legend className="sr-only">Example trade</legend>
          <div className="segments w-full grid-cols-2 max-[20rem]:grid-cols-1">
            {(Object.keys(EXAMPLES) as ExampleKey[]).map((option) => (
              <label key={option} className="segment">
                <input
                  type="radio" name={`${id}example`} value={option}
                  checked={key === option} onChange={() => choose(option)}
                />
                {EXAMPLES[option].option}
              </label>
            ))}
          </div>
        </fieldset>
        <h2 id={`${id}title`} className="type-section mt-6 lg:mt-0 lg:col-span-8 xl:col-span-9 lg:row-start-1 lg:self-end">
          <span className="replay-swap block" data-leaving={key === shown ? undefined : ""}>{example.title}</span>
        </h2>
        <p className="mt-2 lg:col-span-8 xl:col-span-9">Illustrative example, not a recommendation</p>
        <p id={`${id}help`} className="needs-js font-semibold lg:col-span-8 xl:col-span-9">
          Drag across the chart to replay it<span className="max-md:hidden">, day by day</span>
        </p>
        <p className="tabular mt-2 flex justify-between gap-6 lg:col-start-9 xl:col-start-10 lg:row-start-2">
          <span>Day {day}</span>
          <span>
            Closed at <Money amount={close} currency={example.currency} digits={2} />
          </span>
        </p>
      </div>

      <div className="replay-swap" data-leaving={key === shown ? undefined : ""}>
        <div className={`replay-body mt-4 xl:mt-8 ${intro ? "intro" : ""}`}>
          <div className="replay-plot chart-box">
            <div className="relative">
              <Chart example={example} day={day} />
              <div className="replay-hit" {...plot} />
            </div>
            <div className="needs-js mt-2">
              <label htmlFor={`${id}day`} className="type-ui">Day in the example</label>
              <div className="replay-slider">
                <input
                  id={`${id}day`} type="range" min={1} max={DAYS} step={1} value={day}
                  onChange={(e) => go(Number(e.target.value))}
                  onKeyDown={onSliderKey}
                  aria-describedby={`${id}help`}
                  aria-valuetext={`Day ${day} of ${DAYS}, closed at ${money(close, example.currency, 2)}.${event < 0 ? "" : ` ${EVENT_NAMES[event]}.`}`}
                />
              </div>
            </div>
          </div>

          {EVENT_NAMES.map((name, index) => (
            <button
              key={name} type="button" className="replay-button"
              style={{ "--slot": index + 1 } as React.CSSProperties}
              aria-current={active === index ? "step" : undefined}
              onClick={() => jump(index)}
            >
              <span className="step-number">{index + 1}</span>
              {name}
            </button>
          ))}

          {EVENT_NAMES.map((name, index) => (
            <p
              key={name} className="replay-note late"
              style={{ "--slot": index + 1 } as React.CSSProperties}
              data-active={active === index ? "" : undefined}
              data-reached={active >= index ? "" : undefined}
            >
              <span className="replay-note-title">
                <span className="step-number">{index + 1}</span>
                {name}, day {days[index]}
              </span>
              {example.notes[index]}
            </p>
          ))}
          {active < 0 ? (
            <p className="replay-note" data-active="" data-reached="" style={{ "--slot": 1 } as React.CSSProperties}>
              {example.before}
            </p>
          ) : null}

          {marker ? (
            <svg key={`${shown}${active}`} className="replay-leader late" data-draw={touched ? "" : undefined} viewBox="0 0 1248 424" aria-hidden="true" focusable="false">
              <path pathLength={1} d={`M${marker.x + 11} ${marker.y}H936V${slotY}H${MARGIN_X - 5.5}`} />
              <circle cx={MARGIN_X - 5.5} cy={slotY} r={5.5} />
            </svg>
          ) : null}
        </div>

        <p className="read mt-6">{example.after}</p>
        <p className="type-small read mt-2 text-ink-muted">{SMALL_PRINT}</p>

        <Disclosure title="Read this trade as text" className="mt-4">
          <TextVersion exampleKey={shown} />
        </Disclosure>
      </div>

      <p className="sr-only" aria-live="polite">{announcement}</p>
    </figure>
  );
}

function TextVersion({ exampleKey }: { exampleKey: ExampleKey }) {
  const example = EXAMPLES[exampleKey];
  const days = eventDays(example);
  return (
    <div className="cols gap-y-8 pb-6">
      <div className="md:col-span-5 lg:col-span-6">
        <ol className="read space-y-4">
          {EVENT_NAMES.map((name, index) => (
            <li key={name}>
              <strong className="font-semibold">{index + 1}. {name}, day {days[index]}.</strong> {example.notes[index]}
            </li>
          ))}
        </ol>
        <p className="read mt-4">{example.after}</p>
        <h3 className="type-item mt-8">How the size was worked out</h3>
        <dl className="tabular mt-2">
          {example.sums.map(([term, sum]) => (
            <div key={term} className="flex flex-wrap justify-between gap-x-6 border-t border-rule py-2">
              <dt>{term}</dt>
              <dd>{sum}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div
        className="max-h-[28rem] overflow-auto md:col-span-3 lg:col-start-8 lg:col-span-5"
        tabIndex={0} role="region" aria-label={`Prices for ${DAYS} days, ${example.symbol}`}
      >
        <table className="tabular type-small w-full min-w-72 text-right">
          <caption className="sr-only">Synthetic prices of {example.symbol}, days 1 to 24</caption>
          <thead className="sticky top-0 bg-paper">
            <tr>
              <th scope="col" className="py-2 pr-2 text-left font-semibold">Day</th>
              {["Open", "High", "Low", "Close"].map((name) => (
                <th key={name} scope="col" className="py-2 pl-2 font-semibold">{name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {example.candles.map((candle, index) => (
              <tr key={index} className="border-t border-rule">
                <th scope="row" className="py-1.5 text-left font-normal">
                  {index + 1}
                  {days.includes(index + 1) ? `, ${EVENT_NAMES[days.indexOf(index + 1)].toLowerCase()}` : ""}
                </th>
                {candle.map((price, column) => (
                  <td key={column} className="py-1.5 pl-2">{price.toFixed(2)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
