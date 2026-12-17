import { describe, expect, it } from "vitest";
import { matches, minutesAxis, readQuery, weekBlocks, writeQuery } from "@/lib/courses";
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
    expect(readQuery("?market=us&level=expert&hours=5")).toEqual({ market: "us", level: null, pace: null });
    const state = { market: "india", level: "beginner", pace: 2 } as const;
    expect(writeQuery(state)).toBe("?market=india&level=beginner&hours=2");
    expect(readQuery(writeQuery(state))).toEqual(state);
    expect(writeQuery({ market: null, level: null, pace: null })).toBe("");
  });
});

describe("time to finish", () => {
  const course = { delivery: "recorded", weeks: [90, 150, 60] } as const;
  const blocks = (pace: 1 | 2 | 4 | null, delivery: "recorded" | "live" = course.delivery) => weekBlocks({ delivery, weeks: [...course.weeks] }, pace);

  it("fills each week to the hours the visitor has", () => {
    expect(blocks(null)).toEqual([90, 150, 60]);
    expect(blocks(2)).toEqual([120, 120, 60]);
    expect(blocks(4)).toEqual([240, 60]);
  });

  it("keeps the dates of a live course", () => expect(blocks(4, "live")).toEqual([90, 150, 60]));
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
