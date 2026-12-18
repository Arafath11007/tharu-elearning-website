import type { ScheduleBlock } from "./api/client";
import { IST, WEEKDAYS, addDays, dateIn, dayItems, isLive, minutesOf, weekdayOf } from "./schedule";

const DAY = 1440;
/** The grid ends at 3 am. A block that starts before then belongs to the night before. */
const LAST = 27 * 60;
const SUNSET = 18 * 60;

export type WeekBlock = { slug: string; kind: ScheduleBlock["kind"]; live: boolean; night: boolean; left: number; width: number };

/** Rajesh's week as a grid: one row a day, in percent of its width. `cut` is 6 pm, where day turns to night. */
export function weekGrid(schedule: ScheduleBlock[], now: number) {
  const onGrid = (time: string) => (minutesOf(time) < LAST - DAY ? minutesOf(time) + DAY : minutesOf(time));
  // Starts at 6 am, or early enough to leave room for the names of the days.
  const first = Math.min(6 * 60, ...schedule.map((block) => Math.floor(onGrid(block.start) / 60) * 60 - 120));
  const left = (minute: number) => ((Math.min(minute, LAST) - first) / (LAST - first)) * 100;
  const span = (start: number, end: number) => ({ left: left(start), width: left(end) - left(start) });

  const rows = WEEKDAYS.map((name, index) => ({
    name,
    blocks: schedule
      .filter((block) => block.weekdays.includes(((index + (minutesOf(block.start) < LAST - DAY ? 1 : 0)) % 7) + 1))
      .map((block): WeekBlock => {
        const start = onGrid(block.start);
        const length = (minutesOf(block.end) - minutesOf(block.start) + DAY) % DAY || DAY;
        return { slug: block.slug, kind: block.kind, live: isLive(block), night: start >= SUNSET, ...span(start, start + length) };
      }),
  }));

  // New York's clocks change on a Sunday, so one Monday speaks for its week.
  const today = dateIn(now, IST);
  const monday = dayItems([], addDays(today, 1 - weekdayOf(today)));
  const sessions = monday.map(({ lane, start, end }) => ({ night: lane === "us", ...span(start + 6 * 60, end + 6 * 60) }));
  const hours = [9, 12, 15, 18, 21, 24].map((hour) => ({ minute: hour * 60, left: left(hour * 60), night: hour >= 18 }));
  return { rows, sessions, hours, cut: left(SUNSET) };
}
