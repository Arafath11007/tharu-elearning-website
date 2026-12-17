import type { ScheduleBlock } from "./api/client";
import { clock, clockRange, list, longDate } from "./format";

export const IST = "Asia/Kolkata";
export const NEW_YORK = "America/New_York";
const MINUTE = 60_000;
const DAY = 1440;
/** The drawn day runs from 6 am to 6 am, so the US session stays in one piece. */
export const DAY_START = 6 * 60;

export const WEEKDAYS = [
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
] as const;
export const weekdayName = (weekday: number) => WEEKDAYS[(weekday - 1 + 7) % 7];

// Dates and clock changes

const partFormats = new Map<string, Intl.DateTimeFormat>();

function wallClock(at: number, zone: string) {
  let format = partFormats.get(zone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric",
    });
    partFormats.set(zone, format);
  }
  const part = Object.fromEntries(format.formatToParts(at).map(({ type, value }) => [type, +value]));
  return Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute);
}

const offset = (at: number, zone: string) =>
  wallClock(at, zone) - Math.floor(at / MINUTE) * MINUTE;

const minutesOf = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};

/** The instant when a clock in `zone` shows this date and time. */
export function instant(date: string, time: string, zone: string): number {
  const wall = Date.parse(`${date}T00:00Z`) + minutesOf(time) * MINUTE;
  const guess = wall - offset(wall, zone);
  return wall - offset(guess, zone);
}

export const dateIn = (at: number, zone: string) =>
  new Date(wallClock(at, zone)).toISOString().slice(0, 10);

export const addDays = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00Z`) + days * DAY * MINUTE).toISOString().slice(0, 10);

/** 1 for Monday to 7 for Sunday */
export const weekdayOf = (date: string) => new Date(`${date}T00:00Z`).getUTCDay() || 7;

/** The next date in India with this weekday, today included. */
export function nextDate(weekday: number, now: number): string {
  const today = dateIn(now, IST);
  return addDays(today, (weekday - weekdayOf(today) + 7) % 7);
}

// Live sessions

export const isLive = (block: ScheduleBlock) =>
  block.kind === "live_class" || block.kind === "live_questions";

const lengthOf = (block: ScheduleBlock) => {
  const length = minutesOf(block.end) - minutesOf(block.start);
  return length > 0 ? length : length + DAY;
};

export type Session = { block: ScheduleBlock; date: string; start: number; end: number };

export function nextSession(schedule: ScheduleBlock[], now: number): Session | null {
  const today = dateIn(now, IST);
  const sessions: Session[] = [];
  for (const block of schedule) {
    if (!isLive(block) || block.is_placeholder) continue;
    for (let ahead = -1; ahead <= 7; ahead++) {
      const date = addDays(today, ahead);
      if (!block.weekdays.includes(weekdayOf(date))) continue;
      const start = instant(date, block.start, IST);
      const end = start + lengthOf(block) * MINUTE;
      if (end > now) sessions.push({ block, date, start, end });
    }
  }
  return sessions.sort((a, b) => a.start - b.start)[0] ?? null;
}

export function describeSession(session: Session, now: number): { large: string; below: string } {
  const { block, date } = session;
  const start = clock(minutesOf(block.start));
  const end = clock(minutesOf(block.end));
  if (session.start <= now) {
    return { large: `On now, until ${end}`, below: `${block.label}. Times are IST` };
  }
  const today = dateIn(now, IST);
  const until = `${block.label}, until ${end} IST`;
  if (date === today) return { large: `Today, ${start}`, below: until };
  const day = date === addDays(today, 1) ? "Tomorrow" : weekdayName(weekdayOf(date));
  return { large: `${day}, ${start}`, below: `${longDate(date)}. ${until}` };
}

/** "Tuesday and Thursday 7:30 to 8:30 pm, Saturday 6 to 7 pm" */
export function weeklyLine(schedule: ScheduleBlock[]): string {
  return schedule
    .filter((block) => isLive(block) && !block.is_placeholder && block.weekdays.length)
    .toSorted((a, b) => Math.min(...a.weekdays) - Math.min(...b.weekdays))
    .map((block) => {
      const days = list(block.weekdays.toSorted((a, b) => a - b).map(weekdayName));
      const note = block.note ? ` (${block.note.replace(/\.$/, "")})` : "";
      return `${days} ${clockRange(minutesOf(block.start), minutesOf(block.end))}${note}`;
    })
    .join(", ");
}

// One drawn day

export type DayItem = {
  id: string;
  lane: "india" | "us" | "rajesh";
  name: string;
  time: string;
  /** Minutes after 6 am. `end` is cut at the edge of the drawing. */
  start: number;
  end: number;
  live: boolean;
  example: boolean;
};

/** Times as text, naming the day whenever it is not the one being shown. */
function timeText(startOfDay: number, length: number, weekday: number): string {
  const tomorrow = weekdayName(weekday + 1);
  const end = startOfDay + length;
  if (startOfDay >= DAY) return `${clockRange(startOfDay, end)}, ${tomorrow}`;
  if (end > DAY) return `${clock(startOfDay)}, ends ${clock(end)}, ${tomorrow}`;
  return clockRange(startOfDay, end);
}

export function dayItems(schedule: ScheduleBlock[], date: string): DayItem[] {
  const weekday = weekdayOf(date);
  const midnight = instant(date, "00:00", IST);
  const items: DayItem[] = [];

  const add = (startOfDay: number, length: number, rest: Omit<DayItem, "time" | "start" | "end">) =>
    items.push({
      ...rest,
      time: timeText(startOfDay, length, weekday),
      start: startOfDay - DAY_START,
      end: Math.min(startOfDay - DAY_START + length, DAY),
    });

  if (weekday <= 5) {
    const exchange = (id: "india" | "us", name: string, from: string, to: string, zone: string) => {
      const start = instant(date, from, zone);
      const end = instant(date, to, zone);
      add((start - midnight) / MINUTE, (end - start) / MINUTE, {
        id, lane: id, name, live: false, example: false,
      });
    };
    exchange("india", "NSE and BSE", "09:15", "15:30", IST);
    exchange("us", "NYSE and Nasdaq", "09:30", "16:00", NEW_YORK);
  }

  for (const block of schedule) {
    const start = minutesOf(block.start);
    // A block before 6 am belongs to the end of the previous day's line.
    const owner = start < DAY_START ? (weekday % 7) + 1 : weekday;
    if (!block.weekdays.includes(owner)) continue;
    add(start < DAY_START ? start + DAY : start, lengthOf(block), {
      id: block.slug,
      lane: "rajesh",
      name: block.is_placeholder ? `Example: ${block.label}` : block.label,
      live: isLive(block),
      example: block.is_placeholder,
    });
  }
  return items.sort((a, b) => a.start - b.start);
}

/** The exchange hours Home draws. At a weekend they are Monday's. Positions are minutes after 6 am in India. */
export function marketDay(now: number) {
  const at = (wallClock(now, IST) / MINUTE - DAY_START) % DAY;
  // Before 6 am the night still belongs to the day before.
  const today = dateIn(now - DAY_START * MINUTE, IST);
  const closed = weekdayOf(today) > 5;
  const items = dayItems([], closed ? addDays(today, 8 - weekdayOf(today)) : today);
  const hours = (lane: DayItem["lane"]) => {
    const { start, end } = items.find((item) => item.lane === lane)!;
    return { start, end, opens: clock(start + DAY_START), text: clockRange(start + DAY_START, end + DAY_START) };
  };
  return { at, closed, clock: clock(at + DAY_START), india: hours("india"), us: hours("us") };
}

// New York's clock

/** Explains the next change of New York's clocks after this date. */
export function newYorkNote(date: string): string {
  const noon = (day: string) => offset(instant(day, "12:00", NEW_YORK), NEW_YORK);
  const current = noon(date);
  let change = date;
  do change = addDays(change, 1);
  while (noon(change) === current && change < addDays(date, 366));
  const summer = noon(change) < current;
  return (
    `New York is on ${summer ? "summer" : "winter"} time. From ${longDate(change, true)} the US session ` +
    `starts and ends an hour ${summer ? "later" : "earlier"} in India, because New York changes its clocks and India does not.`
  );
}

// Labels that must not touch

/** Puts each label in the first row where it does not touch an earlier one. */
export function assignRows(labels: { at: number; width: number }[], rows = 3, gap = 12): number[] {
  const ends = Array<number>(rows).fill(-Infinity);
  return labels.map(({ at, width }) => {
    const free = ends.findIndex((end) => at >= end + gap);
    const row = free === -1 ? ends.indexOf(Math.min(...ends)) : free;
    ends[row] = at + width;
    return row;
  });
}

/** Moves each label down until it clears the one above and the reserved band. */
export function stackLabels(
  labels: { at: number; height: number }[],
  reserved: { at: number; height: number },
  gap = 4,
): number[] {
  let free = 0;
  return labels.map(({ at, height }) => {
    let top = Math.max(at, free);
    if (top + height + gap > reserved.at && top < reserved.at + reserved.height + gap) {
      top = reserved.at + reserved.height + gap;
    }
    free = top + height + gap;
    return top;
  });
}
