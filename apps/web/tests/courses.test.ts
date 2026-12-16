import { describe, expect, it } from "vitest";
import { matches, minutesAxis, readQuery, weekScale, weeksToFinish, writeQuery } from "@/lib/courses";
import { clockRange, duration, money, numberWord } from "@/lib/format";

const courses = [
  { slug: "foundations", market: "india", level: "beginner" },
  { slug: "price", market: "both", level: "intermediate" },
  { slug: "risk", market: "both", level: "all_levels" },
  { slug: "us", market: "us", level: "intermediate" },
] as const;

describe("course filter", () => {
  it.each([
    [null, null, ["foundations", "price", "risk", "us"]],
    ["india", null, ["foundations", "price", "risk"]],
    ["us", null, ["price", "risk", "us"]],
    [null, "beginner", ["foundations", "risk"]],
    [null, "intermediate", ["price", "risk", "us"]],
    ["us", "beginner", ["risk"]],
    ["india", "intermediate", ["price", "risk"]],
  ] as const)("market %s, level %s", (market, level, expected) => {
    expect(courses.filter((c) => matches(c, { market, level })).map((c) => c.slug)).toEqual(expected);
  });

  it("can match nothing", () => {
    expect(matches(courses[0], { market: "us", level: "intermediate" })).toBe(false);
  });

  it("reads the URL, ignores unknown values and writes it back", () => {
    expect(readQuery("?market=us&level=expert&pace=4")).toEqual({ market: "us", level: null, pace: null });
    const state = { market: "india", level: "beginner", pace: 2 } as const;
    expect(writeQuery(state)).toBe("?market=india&level=beginner&pace=2");
    expect(readQuery(writeQuery(state))).toEqual(state);
    expect(writeQuery({ market: null, level: null, pace: null })).toBe("");
  });
});

describe("time to finish", () => {
  const course = { delivery: "recorded", duration_weeks: 4, total_minutes: 540 } as const;

  it("divides the study time by the weekly hours", () => {
    expect(weeksToFinish(course, null)).toBe(4);
    expect(weeksToFinish(course, 1)).toBe(9);
    expect(weeksToFinish(course, 2)).toBe(5);
    expect(weeksToFinish({ ...course, total_minutes: 30 }, 5)).toBe(1);
  });

  it("keeps the dates of a live course", () => {
    expect(weeksToFinish({ ...course, delivery: "live" }, 5)).toBe(4);
  });

  it("uses one scale for every course", () => {
    expect(weekScale([course, { ...course, total_minutes: 820 }])).toBe(14);
  });
});

it.each([[40, 10, 40], [32, 10, 40], [41, 15, 45], [75, 15, 75], [60, 15, 60], [76, 30, 90]])(
  "ends the minutes axis just above a %i minute lesson", (longest, step, top) => {
    expect(minutesAxis(longest)).toEqual({ step, top });
  },
);

it("formats durations, amounts and times", () => {
  expect([45, 60, 135].map(duration)).toEqual(["45 min", "1 h", "2 h 15 min"]);
  expect(money(4999, "INR")).toBe("₹4,999");
  expect(money(200000, "INR")).toBe("₹2,00,000");
  expect(money(388, "INR", 2)).toBe("₹388.00");
  expect(money(168, "USD", 2)).toBe("$168.00");
  expect(clockRange(555, 930)).toBe("9:15 am to 3:30 pm");
  expect(numberWord(4)).toBe("four");
});
