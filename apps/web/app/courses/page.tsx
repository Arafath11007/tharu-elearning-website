import type { Metadata } from "next";
import Link from "next/link";
import { CourseComparison } from "@/components/course-comparison";
import { getCourses, getProfile } from "@/lib/api/client";

const INTRO = "Compare what each course covers, how long it takes and what it costs.";

export const metadata: Metadata = { title: "Courses", description: INTRO, alternates: { canonical: "/courses" } };

export default async function Courses() {
  const [courses, { site }] = await Promise.all([getCourses(), getProfile()]);
  const heading = (
    <>
      <h1 className="type-title">Courses</h1>
      <p className="type-lead read mt-4">{INTRO}</p>
    </>
  );
  return (
    <div className="page pt-10 pb-18 md:pt-18 md:pb-24">
      {courses.length ? (
        <CourseComparison courses={courses} heading={heading} />
      ) : (
        <>
          {heading}
          <p className="mt-12">No courses are open right now.</p>
          <p><Link href="/contact" className="standalone">Ask a question</Link></p>
        </>
      )}
      <p className="read mt-8">{site.short_disclaimer}</p>
    </div>
  );
}
