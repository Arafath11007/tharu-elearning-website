"use client";

import { type CSSProperties, useEffect, useState } from "react";
import type { ScheduleBlock } from "@/lib/api/client";
import { clock, longDate, noBreak } from "@/lib/format";
import {
  type DayItem, DAY_START, IST, WEEKDAYS, assignRows, dateIn, dayItems, newYorkNote, nextDate, stackLabels, weekdayName, weekdayOf,
} from "@/lib/schedule";

const HOURS = Array.from({ length: 9 }, (_, index) => index * 180);
const MIDNIGHT = 1440 - DAY_START;
const PER_MINUTE = 0.6;
const LINE = 18;
/** A safe average for 14 px text, so labels can be placed without measuring them. */
const CHARACTER = 7.4;
const LANE_X: Record<DayItem["lane"], number> = { india: 56, us: 100, rajesh: 144 };

/** The drawing grows with the visitor's text size. */
const rem = (px: number) => `${px / 16}rem`;
const vars = (values: Record<`--${string}`, string | number>) => values as CSSProperties;
const widthOf = (item: DayItem) => Math.ceil(Math.max(item.name.length, item.time.length) * CHARACTER);

/** Rows under Rajesh's lane for a drawing of this width */
function rowsFor(items: DayItem[], width: number): number[] {
  return assignRows(items.map((item) => ({
    at: Math.min((item.start / 1440) * width, width - widthOf(item)),
    width: widthOf(item),
  })));
}

const linesIn = (text: string, width: number) => Math.ceil((text.length * CHARACTER * 1.08) / width);

function topsFor(items: { start: number; name: string; time: string }[], width: number): number[] {
  return stackLabels(
    items.map((item) => ({ at: item.start * PER_MINUTE, height: (linesIn(item.name, width) + (item.time ? linesIn(item.time, width) : 0)) * LINE })),
    { at: MIDNIGHT * PER_MINUTE + 2, height: LINE },
  );
}

type Props = { schedule: ScheduleBlock[]; renderedAt: number };

export function TeachingWeek({ schedule, renderedAt }: Props) {
  const [now, setNow] = useState(renderedAt);
  const [chosen, setChosen] = useState<number | null>(null);

  // The page may have been built yesterday.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(Date.now());
  }, []);

  const weekday = chosen ?? weekdayOf(dateIn(now, IST));
  const name = weekdayName(weekday);
  const date = nextDate(weekday, now);
  const items = dayItems(schedule, date);
  const week = WEEKDAYS.map((_, index) => ({ weekday: index + 1, items: dayItems(schedule, nextDate(index + 1, now)) }));
  const published = schedule.length > 0;

  return (
    <>
      <div className="mt-12 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h3 className="type-item">{published ? "Rajesh's week" : "Market hours"}</h3>
          <p className="tabular">{name} {longDate(date)}</p>
        </div>
        <fieldset className="needs-js w-full md:w-auto">
          <legend className="sr-only">Show hours for</legend>
          <div className="segments w-full grid-cols-7 max-[20rem]:grid-cols-4 max-[11rem]:grid-cols-3 md:w-[28rem]">
            {WEEKDAYS.map((full, index) => {
              const live = week[index].items.filter((item) => item.live);
              const real = live.some((item) => !item.example);
              return (
                <label key={full} className="segment px-0">
                  <input type="radio" name="weekday" value={index + 1} checked={weekday === index + 1} onChange={() => setChosen(index + 1)} />
                  <span aria-hidden="true">{full.slice(0, 3)}</span>
                  <span className="sr-only">{full}{live.length ? (real ? ", live session" : ", example live session") : ""}</span>
                  <span className="day-mark" data-mark={live.length ? (real ? "real" : "example") : undefined} aria-hidden="true" />
                </label>
              );
            })}
          </div>
        </fieldset>
      </div>

      {/* With nothing to draw, a small screen gets the two sentences instead of empty lanes. */}
      {items.length ? null : (
        <div className="mt-6 space-y-1 max-[20rem]:hidden lg:hidden" aria-hidden="true">
          <p>Indian and US markets are closed on {name}</p>
          {published ? <p>No hours listed for {name}</p> : null}
        </div>
      )}
      <DayDrawing key={weekday} items={items} name={name} published={published} changed={chosen !== null} week={week} weekend={weekday > 5} />

      <div className="cols mt-8 gap-y-4">
        {/* The drawing's labels already say this, unless enlarged text has left no room for the drawing. */}
        <div className="sr-only max-[20rem]:not-sr-only">
          <h4 className="type-ui">{name} in order</h4>
          {items.length ? (
            <ol>
              {items.map((item) => <li key={item.id} className="mt-2">{item.name}, {item.time}</li>)}
            </ol>
          ) : null}
          {weekday > 5 ? <p>Indian and US markets are closed on {name}.</p> : null}
          {published && !items.some((item) => item.lane === "rajesh") ? <p>No hours listed for {name}.</p> : null}
          <p className="sr-only" aria-live="polite">{chosen === null ? "" : `Showing ${name}`}</p>
        </div>
        <p className="read lg:col-span-6">{newYorkNote(date)}</p>
        <p className="type-small read text-ink-muted lg:col-start-8 lg:col-span-5">
          Regular session hours, Monday to Friday, excluding exchange holidays and special sessions. All times are IST.
        </p>
      </div>
    </>
  );
}

type DrawingProps = {
  items: DayItem[];
  name: string;
  published: boolean;
  changed: boolean;
  weekend: boolean;
  week: { items: DayItem[] }[];
};

function DayDrawing({ items, name, published, changed, weekend, week }: DrawingProps) {
  const own = items.filter((item) => item.lane === "rajesh");
  const rows = { 928: rowsFor(own, 928), 1248: rowsFor(own, 1248) };
  // The height is that of the fullest day, so choosing another day moves nothing below.
  const deepest = (width: number) => Math.max(1, ...week.flatMap((day) => rowsFor(day.items.filter((item) => item.lane === "rajesh"), width).map((row) => row + 1)));

  const notes = [
    ...(weekend ? [`Indian and US markets are closed on ${name}`] : []),
    ...(published && !own.length ? [`No hours listed for ${name}`] : []),
  ];
  const labels = [...notes.map((note) => ({ id: note, start: 0, name: note, time: "", lane: null, example: false })), ...items];
  const narrow = topsFor(labels, 140);
  const wide = topsFor(labels, 480);

  return (
    <div
      className={`day max-[20rem]:hidden ${items.length ? "" : "max-lg:hidden"}`} aria-hidden="true" data-changed={changed ? "" : undefined}
      style={vars({ "--rows-928": published ? deepest(928) : 0, "--rows-1248": published ? deepest(1248) : 0, "--labels-top": published ? rem(196) : rem(116) })}
    >
      <div className="day-lane wide-only" data-lane="markets" data-closed={weekend ? "" : undefined} />
      <div className="day-lane narrow-only" data-lane="india" />
      <div className="day-lane narrow-only" data-lane="us" />
      {published ? <div className="day-lane" data-lane="rajesh" /> : null}

      {HOURS.map((at) => (
        <span key={at} className="day-line" data-midnight={at === MIDNIGHT ? "" : undefined} style={vars({ "--at": at })} />
      ))}
      {HOURS.map((at, index) => (
        <span key={at} className="day-hour" data-edge={index === 0 ? "start" : index === HOURS.length - 1 ? "end" : undefined} style={vars({ "--at": at })}>
          {at === MIDNIGHT ? <><span className="wide-only">Midnight, next day</span><span className="narrow-only">12 am</span></> : clock(at + DAY_START)}
        </span>
      ))}
      <span className="day-label narrow-only" style={vars({ "--top-narrow": rem(MIDNIGHT * PER_MINUTE + 2), "--top-wide": rem(MIDNIGHT * PER_MINUTE + 2) })}>
        Midnight, next day
      </span>

      <span className="day-lane-name wide-only" data-lane="markets">Markets</span>
      <span className="day-lane-name narrow-only" data-lane="india">India</span>
      <span className="day-lane-name narrow-only" data-lane="us">US</span>
      {published ? (
        <span className="day-lane-name" data-lane="rajesh">
          Rajesh
          {own.some((item) => item.example) ? <strong className="wide-only ml-4 font-bold">Example hours</strong> : null}
        </span>
      ) : null}
      {own.some((item) => item.example) ? <strong className="day-example narrow-only">Example hours</strong> : null}

      <svg className="day-leaders leaders-narrow narrow-only" viewBox="0 0 188 900" focusable="false"><Leaders labels={labels} tops={narrow} /></svg>
      <svg className="day-leaders leaders-wide narrow-only" viewBox="0 0 188 900" focusable="false"><Leaders labels={labels} tops={wide} /></svg>

      {own.map((item, index) => (
        <span key={item.id} className="day-stem wide-only" style={vars({ "--start": item.start, "--row-928": rows[928][index], "--row-1248": rows[1248][index] })} />
      ))}

      {items.map((item) => (
        <div
          key={item.id} className="day-block" data-lane={item.lane}
          data-live={item.live ? "" : undefined} data-example={item.example ? "" : undefined}
          style={vars({ "--start": item.start, "--end": item.end })}
        >
          {item.lane === "rajesh" ? null : <><p className="day-name">{item.name}</p><p className="tabular">{noBreak(item.time)}</p></>}
        </div>
      ))}

      {labels.map((item, index) => {
        const mine = own.findIndex((other) => other.id === item.id);
        return (
          <p
            key={item.id} className={`day-label ${mine < 0 ? "narrow-only" : ""}`} data-example={item.example ? "" : undefined}
            style={vars({
              "--top-narrow": rem(narrow[index]), "--top-wide": rem(wide[index]),
              ...(mine < 0 ? {} : { "--start": item.start, "--width": widthOf(own[mine]), "--row-928": rows[928][mine], "--row-1248": rows[1248][mine] }),
            })}
          >
            <span className="day-name">{item.name}</span>
            <span>{noBreak(item.time)}</span>
          </p>
        );
      })}

      {notes.map((note, index) => (
        <p key={note} className="day-closed wide-only" data-lane={weekend && index === 0 ? "markets" : "rajesh"}><span>{note}</span></p>
      ))}
    </div>
  );
}

/** From each block's edge to its label, which may have moved down. */
function Leaders({ labels, tops }: { labels: { id: string; start: number; lane: DayItem["lane"] | null }[]; tops: number[] }) {
  return labels.map(({ id, start, lane }, index) =>
    lane ? <path key={id} d={`M${LANE_X[lane] + 32} ${start * PER_MINUTE + 9}H180V${tops[index] + 9}H186`} /> : null,
  );
}

/** Every day in words. It works without JavaScript. */
export function WeekAsText({ schedule, renderedAt }: Props) {
  return (
    <dl className="tabular">
      {WEEKDAYS.map((name, index) => {
        const items = dayItems(schedule, nextDate(index + 1, renderedAt));
        return (
          <div key={name} className="border-t border-rule py-3 md:grid md:grid-cols-[8rem_minmax(0,1fr)]">
            <dt className="font-semibold">{name}</dt>
            <dd>
              {index > 4 ? <p>Indian and US markets are closed.</p> : null}
              {items.map((item) => <p key={item.id}>{item.name}, <span className="inline-block">{noBreak(item.time)}</span></p>)}
              {schedule.length > 0 && !items.some((item) => item.lane === "rajesh") ? <p>No hours listed for Rajesh.</p> : null}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
