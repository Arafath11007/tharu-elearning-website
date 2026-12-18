import Link from "next/link";
import type { CSSProperties } from "react";
import type { CourseDetail, CourseModule } from "@/lib/api/client";
import { DELIVERY_LABEL, LEVEL_LABEL } from "@/lib/courses";
import { capitalise, duration, numberWord, plural, roundTo15 } from "@/lib/format";
import { DisclosureIcon } from "./disclosure";
import { Money } from "./money";

/** Side by side while every name still has room. Otherwise one under another at every width. */
const MOST_WEEKS = 22;
const FEWEST_WEEKS = 3;

const weeksOf = (course: CourseDetail) => Math.max(course.duration_weeks, course.modules.length, 1);

const lessonsBefore = (course: CourseDetail, week: number) => course.modules.slice(0, week).reduce((sum, { lessons }) => sum + lessons.length, 0);

/** Native radio buttons, with the panels shown by CSS, so this works without JavaScript. */
export function CourseShelf({ courses }: { courses: CourseDetail[] }) {
  const weeks = courses.map(weeksOf);
  const across = weeks.reduce((sum, count) => sum + count, 0) <= MOST_WEEKS && Math.min(...weeks) >= FEWEST_WEEKS;
  const lessons = courses.reduce((sum, course) => sum + course.lesson_count, 0);
  const longest = Math.max(1, ...courses.flatMap((course) => course.modules.flatMap((week) => week.lessons.map((lesson) => lesson.duration_minutes))));
  const one = courses.length === 1;

  return (
    <section id="courses" className="courses on-turmeric band" aria-labelledby="courses-title">
      <style>{`${courses.map((_, index) => `.courses:has(#course-${index}:checked) #course-panel-${index}`).join(",")}{display:grid}`}</style>
      <div className="page">
        <div className="band-head">
          <h2 id="courses-title" className="type-display">
            {one ? "One course" : `${capitalise(numberWord(courses.length))} courses`}, {plural(lessons, "lesson")}. See inside {one ? "it" : "each one"}.
          </h2>
          <p>Each bar is a lesson, and a taller bar is a longer lesson. Choose a course to see its lessons, its price and what to know first.</p>
        </div>
        <fieldset>
          <legend className="sr-only">Course to show</legend>
          <div className="course-choices" data-once="" data-across={across ? "" : undefined} style={{ "--columns": weeks.map((count) => `minmax(0, ${count}fr)`).join(" ") } as CSSProperties}>
            {courses.map((course, index) => (
              <label key={course.slug} className="course-choice">
                <input type="radio" name="course" id={`course-${index}`} defaultChecked={index === 0} />
                <span className="lesson-bars" aria-hidden="true" style={{ "--share": weeks[index] / Math.max(...weeks) } as CSSProperties}>
                  {Array.from({ length: weeks[index] }, (_, week) => (
                    <span key={week}>
                      {course.modules[week]?.lessons.map((lesson, at) => <i key={lesson.slug} style={{ "--n": lessonsBefore(course, week) + at, "--m": +(lesson.duration_minutes / longest).toFixed(3) } as CSSProperties} />)}
                    </span>
                  ))}
                </span>
                <b>{course.title}</b>
                <small>{LEVEL_LABEL[course.level]}, {plural(course.duration_weeks, "week")}</small>
              </label>
            ))}
          </div>
        </fieldset>
        {courses.map((course, index) => <CoursePanel key={course.slug} course={course} id={`course-panel-${index}`} />)}
      </div>
    </section>
  );
}

function CoursePanel({ course, id }: { course: CourseDetail; id: string }) {
  const facts = [
    ["Level", LEVEL_LABEL[course.level]],
    ["How you study", DELIVERY_LABEL[course.delivery]],
    ["Before you start", course.prerequisites],
    ["Suggested pace", `${plural(course.duration_weeks, "week")}, about ${duration(roundTo15(course.total_minutes / course.duration_weeks))} a week`],
  ];
  const taught = course.modules.filter((week) => week.lessons.length);
  return (
    <article id={id} className="course-panel" aria-labelledby={`${id}-title`}>
      <div>
        <h3 id={`${id}-title`}>{course.title}</h3>
        <p className="type-lead mt-4">{course.summary}</p>
        <dl>{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
          <p><span className="figure text-[2.5rem] leading-none"><Money amount={course.price_amount} currency={course.price_currency} /></span> for the full course</p>
          <Link href={`/courses/${course.slug}`} className="button" aria-label={`See the course: ${course.title}`}>See the course</Link>
        </div>
      </div>
      <div>
        {taught.length
          ? taught.map((week, index) => <Week key={week.slug} week={week} open={index === 0} />)
          : <p>The lesson list is being prepared. <Link href="/contact" className="inline-flex min-h-11 items-center">Ask Rajesh for the outline.</Link></p>}
      </div>
    </article>
  );
}

function Week({ week, open }: { week: CourseModule; open: boolean }) {
  return (
    <details className="week" open={open}>
      <summary><span>Week {week.week_number}</span><b>{week.title}</b><DisclosureIcon /></summary>
      <ol>
        {week.lessons.map((lesson) => (
          <li key={lesson.slug}><span>{lesson.duration_minutes} min</span><div><b>{lesson.title}</b><p>{lesson.summary}</p></div></li>
        ))}
      </ol>
    </details>
  );
}
