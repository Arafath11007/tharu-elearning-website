import type { Metadata } from "next";
import Link from "next/link";
import { CourseFinder } from "@/components/course-finder";
import { getCourseDetails, getProfile } from "@/lib/api/client";
import { minutesIn } from "@/lib/courses";

const LEAD = "Every course shows its lessons, its price and what to know before you start. If you have never placed an order, choose Beginner.";

export const metadata: Metadata = { title: "Courses", description: LEAD, alternates: { canonical: "/courses" } };

export default async function Courses() {
  const [courses, { site }] = await Promise.all([getCourseDetails(), getProfile()]);
  const heading = <h1 className="type-page-long">Start with what you know</h1>;
  return (
    <>
      {courses.length ? (
        <CourseFinder
          heading={heading} lead={LEAD}
          // Only what the list shows. The lessons stay on the server.
          courses={courses.map(({ slug, title, summary, market, level, delivery, duration_weeks, total_minutes, prerequisites, price_amount, price_currency, modules }) => ({
            slug, title, summary, market, level, delivery, duration_weeks, total_minutes, prerequisites, price_amount, price_currency,
            weeks: modules.map(minutesIn),
          }))}
        />
      ) : (
        <>
          <div className="page-head panel on-turmeric page" data-head="">{heading}</div>
          <section className="page band border-b-[1.5px] border-ink">
            <h2 className="type-display">No courses are open right now.</h2>
            <p className="mt-4">Ask Rajesh what he plans to teach next.</p>
            <Link href="/contact" className="button mt-6">Ask a question</Link>
          </section>
        </>
      )}
      <section className="page band" aria-labelledby="unsure-title">
        <h2 id="unsure-title" className="type-display">Still not sure?</h2>
        <p className="mt-4 max-w-[34em]">
          Tell Rajesh what you already know. He can suggest where to start, or tell you that a course is not for you.
        </p>
        <Link href="/contact" className="button mt-6">Ask Rajesh a question</Link>
        <p className="risk-note mt-10 text-mute">{site.short_disclaimer}</p>
      </section>
    </>
  );
}
