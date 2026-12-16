import type { Lesson } from "@/lib/api/client";
import { capitalise, duration } from "@/lib/format";

export function LessonList({ summary, lessons }: { summary: string; lessons: Lesson[] }) {
  return (
    <div className="pl-8 max-[20rem]:pl-0">
      <p className="read">{summary}</p>
      <ul className="mt-4 space-y-6 border-l border-rule pl-6">
        {lessons.map((lesson) => (
          <li key={lesson.slug}>
            <h4 className="type-ui">{lesson.title}</h4>
            <p className="type-small tabular mt-1 flex items-center gap-2">
              <span className={`kind-key kind-${lesson.kind}`} aria-hidden="true" />
              <span>
                {capitalise(lesson.kind)}, {duration(lesson.duration_minutes)}
                {lesson.kind === "live" ? ". Rajesh confirms the date by email" : ""}
              </span>
            </p>
            <p className="read mt-1">{lesson.summary}</p>
            {lesson.note ? (
              <p className="read mt-2 flex gap-2 text-ink-muted">
                <svg className="mt-1 flex-none" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" focusable="false">
                  <circle cx="9" cy="9" r="7.5" />
                  <path d="M9 8v5M9 4.75v1.5" />
                </svg>
                <span className="min-w-0"><strong className="font-semibold">Check first:</strong> {lesson.note}</span>
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
