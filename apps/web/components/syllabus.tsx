import type { CourseModule, Lesson } from "@/lib/api/client";
import { minutesIn } from "@/lib/courses";
import { capitalise, duration, plural } from "@/lib/format";
import { DisclosureIcon } from "./disclosure";
import { OpenAllWeeks } from "./week-controls";

/** Every week as a native disclosure, so it works without JavaScript. */
export function Syllabus({ weeks }: { weeks: CourseModule[] }) {
  return (
    <>
      <div id="syllabus" className="syllabus">
        {weeks.map((week) => (
          <details key={week.slug} id={week.slug} className="week">
            <summary>
              <span>Week {week.week_number}</span><b>{week.title}</b>
              <span className="week-facts">{plural(week.lessons.length, "lesson")}, {duration(minutesIn(week))}</span>
              <DisclosureIcon />
            </summary>
            <div className="fade-open">
              {week.summary ? <p className="week-summary">{week.summary}</p> : null}
              <ol>{week.lessons.map((lesson) => <LessonRow key={lesson.slug} lesson={lesson} />)}</ol>
            </div>
          </details>
        ))}
      </div>
      <OpenAllWeeks list="syllabus" />
    </>
  );
}

function LessonRow({ lesson }: { lesson: Lesson }) {
  return (
    <li>
      <span>{duration(lesson.duration_minutes)}</span>
      <div>
        <b>{lesson.title}</b>
        <p>{capitalise(lesson.kind)}. {lesson.summary}{lesson.kind === "live" ? " Rajesh confirms the date by email." : ""}</p>
        {lesson.note ? <p className="week-check"><strong>Check first:</strong> {lesson.note}</p> : null}
      </div>
    </li>
  );
}
