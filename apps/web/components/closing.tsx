import Link from "next/link";
import type { CSSProperties } from "react";
import type { CourseSummary } from "@/lib/api/client";
import { matches } from "@/lib/courses";

const PATHS = [
  { query: "?level=beginner", filter: { level: "beginner", market: null }, title: "I am starting from zero", to: "Beginner courses" },
  { query: "?level=intermediate", filter: { level: "intermediate", market: null }, title: "I can already read a chart", to: "Intermediate courses" },
  { query: "?market=us", filter: { level: null, market: "us" }, title: "I want to learn about US stocks", to: "US market courses" },
] as const;

/** The end of Home: three ways into the courses, then a question. A way in with no course behind it is left out. */
export function Closing({ courses }: { courses: Pick<CourseSummary, "market" | "level">[] }) {
  const paths = PATHS.filter(({ filter }) => courses.some((course) => matches(course, filter)));
  return (
    <section className="closing on-ink page" aria-labelledby="closing-title">
      <div>
        <h2 id="closing-title" className="type-display">Not sure where to start?</h2>
        <p className="type-lead mt-5 mb-7 max-w-[26em] text-ink-soft">Tell Rajesh what you already know and what confuses you. He replies by email.</p>
        <Link href="/contact" className="button">Ask Rajesh a question</Link>
      </div>
      {paths.length ? (
        <ul className="paths" data-once="">
          {paths.map(({ query, title, to }, index) => (
            <li key={query} style={{ "--n": index } as CSSProperties}><Link href={`/courses${query}`}><b>{title}</b><span>{to}</span></Link></li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
