import { describe, expect, it } from "vitest";
import type { ScheduleBlock } from "@/lib/api/client";
import {
  IST, NEW_YORK, dayItems, describeSession, instant, newYorkNote, nextDate, nextSession, weeklyLine, marketDay,
} from "@/lib/schedule";
import { weekGrid } from "@/lib/week";

const block = (over: Partial<ScheduleBlock>): ScheduleBlock => ({
  slug: "live-class", kind: "live_class", label: "Live class", weekdays: [2, 4],
  start: "19:30", end: "20:30", note: null, is_placeholder: false, ...over,
});
const week = [
  block({}),
  block({ slug: "live-questions", kind: "live_questions", label: "Live questions", weekdays: [6], start: "18:00", end: "19:00" }),
];
const at = (date: string, time: string) => instant(date, time, IST);
const large = (schedule: ScheduleBlock[], now: number) => {
  const session = nextSession(schedule, now);
  return session && describeSession(session, now);
};
const usHours = (date: string) => dayItems([], date).find((item) => item.lane === "us")?.time;

describe("US session in India time", () => {
  it.each([
    ["2026-12-16", "8 pm, ends 2:30 am, Thursday"],
    ["2027-07-16", "7 pm, ends 1:30 am, Saturday"],
    // New York changes on 14 March and 7 November 2027, both Sundays.
    ["2027-03-12", "8 pm, ends 2:30 am, Saturday"],
    ["2027-03-15", "7 pm, ends 1:30 am, Tuesday"],
    ["2027-11-05", "7 pm, ends 1:30 am, Saturday"],
    ["2027-11-08", "8 pm, ends 2:30 am, Tuesday"],
  ])("%s", (date, hours) => expect(usHours(date)).toBe(hours));

  it("is closed at the weekend", () => {
    expect(dayItems([], "2026-12-19")).toEqual([]);
    expect(dayItems([], "2026-12-20")).toEqual([]);
  });

  it("explains the next clock change", () => {
    expect(newYorkNote("2026-12-16")).toBe(
      "New York is on winter time. From 14 March 2027 the US session starts and ends an hour earlier in India, because New York changes its clocks and India does not.",
    );
    expect(newYorkNote("2027-03-13")).toContain("winter time. From 14 March 2027");
    expect(newYorkNote("2027-03-14")).toContain("summer time. From 7 November 2027");
    expect(newYorkNote("2027-07-16")).toContain("an hour later in India");
  });

  it("converts across both offsets", () => {
    expect(new Date(instant("2026-12-16", "09:30", NEW_YORK)).toISOString()).toBe("2026-12-16T14:30:00.000Z");
    expect(new Date(instant("2027-07-16", "09:30", NEW_YORK)).toISOString()).toBe("2027-07-16T13:30:00.000Z");
  });
});

describe("next live session", () => {
  it.each([
    ["2026-12-15", "15:00", "Today, 7:30 pm", "Live class, until 8:30 pm IST"],
    ["2026-12-16", "15:00", "Tomorrow, 7:30 pm", "17 December. Live class, until 8:30 pm IST"],
    ["2026-12-17", "19:45", "On now, until 8:30 pm", "Live class. Times are IST"],
    ["2026-12-17", "20:30", "Saturday, 6 pm", "19 December. Live questions, until 7 pm IST"],
    ["2026-12-19", "19:00", "Tuesday, 7:30 pm", "22 December. Live class, until 8:30 pm IST"],
  ])("on %s at %s", (date, time, line, below) => {
    const now = at(date, time);
    expect(large(week, now)).toEqual({ large: line, below });
  });

  it("uses India's date for a visitor whose own day differs", () => {
    // 10:30 pm on Wednesday in New York is already Thursday morning in India.
    const now = instant("2026-12-16", "22:30", NEW_YORK);
    expect(large(week, now)?.large).toBe("Today, 7:30 pm");
  });

  it("stays on through midnight", () => {
    const late = [block({ weekdays: [2], start: "23:30", end: "00:30" })];
    expect(large(late, at("2026-12-16", "00:15"))?.large).toBe("On now, until 12:30 am");
    expect(large(late, at("2026-12-16", "00:30"))?.large).toBe("Tuesday, 11:30 pm");
  });

  it("ignores example blocks, other kinds and an empty timetable", () => {
    const now = at("2026-12-16", "15:00");
    expect(nextSession([], now)).toBeNull();
    expect(nextSession(week.map((b) => ({ ...b, is_placeholder: true })), now)).toBeNull();
    expect(nextSession([block({ kind: "trading" })], now)).toBeNull();
  });

  it("lists the week in one line", () => {
    expect(weeklyLine(week)).toBe("Tuesday and Thursday 7:30 to 8:30 pm, Saturday 6 to 7 pm");
    expect(weeklyLine([block({ note: "Ask anything." })])).toBe("Tuesday and Thursday 7:30 to 8:30 pm (Ask anything)");
  });
});

describe("the drawn day", () => {
  it("stands for the next date with that weekday, today included", () => {
    const now = at("2026-12-16", "15:00");
    expect(nextDate(3, now)).toBe("2026-12-16");
    expect(nextDate(2, now)).toBe("2026-12-22");
  });

  it("draws a block before 6 am at the end of the previous day", () => {
    const early = [block({ weekdays: [2], start: "01:00", end: "02:00" })];
    const monday = dayItems(early, "2026-12-21").find((item) => item.lane === "rajesh");
    expect(monday).toMatchObject({ start: 19 * 60, end: 20 * 60, time: "1 to 2 am, Tuesday" });
    expect(dayItems(early, "2026-12-22").some((item) => item.lane === "rajesh")).toBe(false);
  });

  it("wraps from Sunday to Monday", () => {
    const early = [block({ weekdays: [1], start: "05:00", end: "05:30" })];
    expect(dayItems(early, "2026-12-20")[0].time).toBe("5 to 5:30 am, Monday");
  });

  it("cuts a block at 6 am and keeps its full time", () => {
    const long = [block({ weekdays: [6], start: "23:00", end: "07:00" })];
    expect(dayItems(long, "2026-12-19")[0]).toMatchObject({ end: 1440, time: "11 pm, ends 7 am, Sunday" });
  });

  it("marks example blocks in their own text", () => {
    const [item] = dayItems([block({ is_placeholder: true, weekdays: [6] })], "2026-12-19");
    expect(item).toMatchObject({ name: "Example: Live class", example: true });
  });
});

describe("the hours on Home", () => {
  it.each([
    ["winter", "2026-12-16", "8 pm", "8 pm to 2:30 am"],
    ["summer", "2027-07-14", "7 pm", "7 pm to 1:30 am"],
    ["the first weekday after New York's clocks go forward", "2027-03-15", "7 pm", "7 pm to 1:30 am"],
  ])("follow New York in %s", (_, date, opens, text) => {
    const { us, india, closed } = marketDay(at(date, "12:00"));
    expect(us).toMatchObject({ opens, text });
    expect(india).toMatchObject({ start: 195, end: 570, opens: "9:15 am", text: "9:15 am to 3:30 pm" });
    expect(closed).toBe(false);
  });

  it("count the small hours as part of the night before", () => {
    // Saturday 1:30 am in India is still Friday's US session.
    expect(marketDay(at("2026-12-19", "01:30"))).toMatchObject({ closed: false, at: 19.5 * 60, clock: "1:30 am" });
    expect(marketDay(at("2026-12-21", "05:00")).closed).toBe(true);
  });

  it("show Monday's hours at a weekend", () => {
    // New York's clocks change on Sunday 14 March 2027, so Saturday already shows the new hour.
    expect(marketDay(at("2027-03-13", "12:00"))).toMatchObject({ closed: true, us: { opens: "7 pm" } });
  });
});

describe("Rajesh's week as a grid", () => {
  const now = at("2026-12-16", "12:00");
  // 6 am to 3 am is 21 hours.
  const hour = (after: number) => (after / 21) * 100;

  it("draws both markets, with New York's own clock", () => {
    const [india, us] = weekGrid([], now).sessions;
    expect(india.left).toBeCloseTo(hour(3.25));
    expect(us.left).toBeCloseTo(hour(14));
    expect(us.left + us.width).toBeCloseTo(hour(20.5));
    expect(weekGrid([], at("2027-07-14", "12:00")).sessions[1].left).toBeCloseTo(hour(13));
  });

  it("puts a block after midnight on the night before", () => {
    const { rows } = weekGrid([block({ weekdays: [1], start: "01:00", end: "02:00" })], now);
    expect(rows.filter((row) => row.blocks.length).map((row) => row.name)).toEqual(["Sunday"]);
    expect(rows[6].blocks[0].left).toBeCloseTo(hour(19));
  });

  it("starts earlier for an early block, and turns to night at 6 pm", () => {
    const early = weekGrid([block({ weekdays: [3], start: "05:00", end: "06:00" })], now);
    expect(early.cut).toBeCloseTo((15 / 24) * 100);
    expect(early.rows[2].blocks[0].left).toBeCloseTo((2 / 24) * 100);
    expect(weekGrid([], now).cut).toBeCloseTo(hour(12));
  });
});
