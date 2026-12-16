import type { CourseSummary } from "./api/client";

export const MARKETS = ["india", "us"] as const;
export const LEVELS = ["beginner", "intermediate"] as const;
export const PACES = [1, 2, 3, 5] as const;
export type Pace = (typeof PACES)[number] | null;
export type Filters = {
  market: (typeof MARKETS)[number] | null;
  level: (typeof LEVELS)[number] | null;
};

export const LEVEL_LABEL: Record<CourseSummary["level"], string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  all_levels: "All levels",
};
export const MARKET_LABEL: Record<CourseSummary["market"], string> = {
  india: "India",
  us: "US",
  both: "India and US",
};
export const DELIVERY_LABEL: Record<CourseSummary["delivery"], string> = {
  recorded: "Recorded, at your own pace",
  live: "Live online, at set times",
  recorded_with_live: "Recorded, with live sessions",
};

export function matches(
  course: Pick<CourseSummary, "market" | "level">,
  { market, level }: Filters,
): boolean {
  return (
    (!market || course.market === market || course.market === "both") &&
    (!level || course.level === level || course.level === "all_levels")
  );
}

/** Unknown values are ignored. */
export function readQuery(search: string): Filters & { pace: Pace } {
  const query = new URLSearchParams(search);
  const pick = <T extends string | number>(options: readonly T[], value: string | null) =>
    options.find((option) => String(option) === value) ?? null;
  return {
    market: pick(MARKETS, query.get("market")),
    level: pick(LEVELS, query.get("level")),
    pace: pick(PACES, query.get("pace")),
  };
}

export function writeQuery({ market, level, pace }: Filters & { pace: Pace }): string {
  const query = new URLSearchParams();
  if (market) query.set("market", market);
  if (level) query.set("level", level);
  if (pace) query.set("pace", String(pace));
  const text = query.toString();
  return text ? `?${text}` : "";
}

export function weeksToFinish(
  course: Pick<CourseSummary, "delivery" | "duration_weeks" | "total_minutes">,
  pace: Pace,
): number {
  if (!pace || course.delivery === "live") return course.duration_weeks;
  return Math.max(1, Math.ceil(course.total_minutes / 60 / pace));
}

/** Weeks on the fixed scale: the longest any course on the page can take. */
export const weekScale = (courses: Parameters<typeof weeksToFinish>[0][]) =>
  Math.max(1, ...courses.flatMap((course) => [course.duration_weeks, weeksToFinish(course, 1)]));

/** The minutes axis of the lesson chart ends just above the longest lesson. */
export function minutesAxis(longest: number): { step: number; top: number } {
  const step = longest <= 40 ? 10 : longest <= 75 ? 15 : 30;
  return { step, top: Math.ceil(longest / step) * step };
}
