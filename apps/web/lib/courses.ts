import type { CourseSummary } from "./api/client";
import { duration, plural, roundTo15 } from "./format";

export const MARKETS = ["india", "us"] as const;
export const LEVELS = ["beginner", "intermediate"] as const;
export const PACES = [1, 2, 3, 4] as const;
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
    pace: pick(PACES, query.get("hours")),
  };
}

export function writeQuery({ market, level, pace }: Filters & { pace: Pace }): string {
  const query = new URLSearchParams();
  if (market) query.set("market", market);
  if (level) query.set("level", level);
  if (pace) query.set("hours", String(pace));
  const text = query.toString();
  return text ? `?${text}` : "";
}

/** The study minutes of each week: as suggested, or filled to the hours the visitor has. Live dates cannot move. */
export function weekBlocks({ delivery, weeks }: { delivery: CourseSummary["delivery"]; weeks: number[] }, pace: Pace): number[] {
  if (!pace || delivery === "live") return weeks;
  const full = pace * 60;
  const total = weeks.reduce((sum, minutes) => sum + minutes, 0);
  return Array.from({ length: Math.ceil(total / full) }, (_, index) => Math.min(full, total - index * full));
}

export const minutesIn = (week: { lessons: { duration_minutes: number }[] }) => week.lessons.reduce((sum, lesson) => sum + lesson.duration_minutes, 0);

/** "4 weeks, about 1 h 15 min a week" */
export const suggestedPace = ({ duration_weeks, total_minutes }: Pick<CourseSummary, "duration_weeks" | "total_minutes">) =>
  plural(duration_weeks, "week") + (total_minutes ? `, about ${duration(roundTo15(total_minutes / duration_weeks))} a week` : "");

/**
 * The ground of a course's two panels. Left is the market's own colour, right the page beside it. A course on both
 * markets is day on the left and night on the right.
 */
export const marketGrounds = (market: CourseSummary["market"]) => ({
  left: market === "us" ? "panel on-ink" : "panel on-turmeric",
  right: market === "india" ? "panel" : "panel on-ink-deep",
});

/** The minutes axis of the lesson chart ends just above the longest lesson. */
export function minutesAxis(longest: number): { step: number; top: number } {
  const step = longest <= 40 ? 10 : longest <= 75 ? 15 : 30;
  return { step, top: Math.ceil(longest / step) * step };
}
