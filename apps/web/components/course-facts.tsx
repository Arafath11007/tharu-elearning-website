import type { CourseDetail } from "@/lib/api/client";
import { DELIVERY_LABEL, LEVEL_LABEL, MARKET_LABEL } from "@/lib/courses";
import { duration, plural, roundTo15 } from "@/lib/format";
import { Money } from "./money";

export function Price({ course }: { course: CourseDetail }) {
  return (
    <p>
      <span className="type-item"><Money amount={course.price_amount} currency={course.price_currency} /></span>{" "}
      <span className="lg:block">for the full course</span>
    </p>
  );
}

export function CourseFacts({ course, className, across = false }: { course: CourseDetail; className: string; across?: boolean }) {
  const aWeek = duration(roundTo15(course.total_minutes / course.duration_weeks));
  const facts = [
    ["Suggested pace", `${plural(course.duration_weeks, "week")}, about ${aWeek} a week`],
    ["How you study", DELIVERY_LABEL[course.delivery]],
    ["Level", LEVEL_LABEL[course.level]],
    ["Market", MARKET_LABEL[course.market]],
  ];
  return (
    <dl className={`tabular ${across ? "grid gap-x-6 gap-y-4 md:grid-cols-4" : "space-y-4"} ${className}`}>
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt className="type-small text-ink-muted">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
