import Link from "next/link";
import type { CSSProperties } from "react";
import type { CourseDetail } from "@/lib/api/client";
import { capitalise, duration, numberWord, plural } from "@/lib/format";
import { LEVEL_LABEL } from "@/lib/courses";
import { Money } from "./money";

const MAX_WEEKS_IN_ROW = 20;
const CONTENT = 1248;
const MIN_COLUMN = 160;

const weeksOf = (course: CourseDetail) => Math.max(course.duration_weeks, course.modules.length, 1);

/** Study minutes for each week. A week without a module has no bar. */
function studyTime(course: CourseDetail): number[] {
  const minutes = course.modules.map((week) => week.lessons.reduce((sum, lesson) => sum + lesson.duration_minutes, 0));
  return Array.from({ length: weeksOf(course) }, (_, index) => minutes[index] ?? 0);
}

function inRows(courses: CourseDetail[]): CourseDetail[][] {
  const rows: CourseDetail[][] = [];
  let used = Infinity;
  for (const course of courses) {
    const weeks = weeksOf(course);
    if (used + weeks > MAX_WEEKS_IN_ROW) {
      rows.push([]);
      used = 0;
    }
    rows.at(-1)!.push(course);
    used += weeks;
  }
  return rows;
}

export function LearningPath({ courses }: { courses: CourseDetail[] }) {
  const rows = inRows(courses);
  const rowWeeks = rows.map((row) => row.reduce((sum, course) => sum + weeksOf(course), 0));
  // Every row keeps the scale of the fullest one.
  const scaleWeeks = Math.max(...rowWeeks);
  const narrowest = Math.min(...courses.map(weeksOf));
  const wide = (narrowest / scaleWeeks) * CONTENT >= MIN_COLUMN;
  const hours = Math.floor(Math.max(...courses.flatMap(studyTime)) / 60) + 1;
  const total = courses.reduce((sum, course) => sum + course.duration_weeks, 0);
  const count = numberWord(courses.length);

  return (
    <section className="section page" aria-labelledby="path-title">
      <h2 id="path-title" className="type-section max-w-[22ch] lg:max-w-none">
        {courses.length === 1 ? "One course" : `${capitalise(count)} courses, in the order to take them`}
      </h2>
      <p className="read mt-4">
        Each bar is one week at the suggested pace. Its{" "}
        <span className={wide ? "lg:hidden" : ""}>length</span>
        {wide ? <span className="hidden lg:inline">height</span> : null} is the study time that week.
      </p>
      <ol className={`path mt-8 ${wide ? "path-wide" : ""}`} style={{ "--hours": hours } as CSSProperties}>
        {rows.map((row, index) => (
          <li key={index} className="path-row">
            <ol className="path-courses" style={{ gridTemplateColumns: row.map((course) => `${weeksOf(course)}fr`).join(" "), "--share": rowWeeks[index] / scaleWeeks } as CSSProperties}>
              {row.map((course) => <PathCourse key={course.slug} course={course} />)}
            </ol>
            <div className="path-scale" aria-hidden="true">
              {Array.from({ length: hours }, (_, hour) => (
                <span key={hour} style={{ "--h": hour + 1 } as CSSProperties}><i>{hour + 1} h</i></span>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-6 flex flex-wrap items-center gap-x-8">
        {courses.length > 1 ? (
          <span>All {count}, one after another, take {plural(total, "week")} at the suggested pace.</span>
        ) : null}
        <Link href="/courses" className="standalone">Compare the courses</Link>
      </p>
    </section>
  );
}

function PathCourse({ course }: { course: CourseDetail }) {
  return (
    <li className="path-course" data-anywhere={course.level === "all_levels" ? "" : undefined} style={{ "--weeks": weeksOf(course) } as CSSProperties}>
      <div className="path-bars" aria-hidden="true">
        {studyTime(course).map((minutes, week) => (
          <span key={week} className="path-bar" style={{ "--m": minutes } as CSSProperties} />
        ))}
      </div>
      <div className="path-text">
        <h3 className="type-item">
          <Link href={`/courses/${course.slug}`} className="text-ink no-underline after:absolute after:inset-0 hover:text-ink hover:underline">
            {course.title}
          </Link>
        </h3>
        <p className="tabular mt-1">{plural(course.duration_weeks, "week")}, {duration(course.total_minutes)}</p>
        <p>{course.level === "all_levels" ? "Fits anywhere" : LEVEL_LABEL[course.level]}</p>
        <p><Money amount={course.price_amount} currency={course.price_currency} /></p>
      </div>
    </li>
  );
}
