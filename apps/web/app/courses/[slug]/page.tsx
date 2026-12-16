import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import NotFoundPage, { metadata as missing } from "@/app/not-found";
import { CourseFacts, Price } from "@/components/course-facts";
import { EnquirySection } from "@/components/enquiry-section";
import { FaqList } from "@/components/faq-list";
import { LessonChart } from "@/components/lesson-chart";
import { LessonList } from "@/components/lesson-list";
import { Syllabus } from "@/components/syllabus";
import { getCourse, getCourses, getProfile } from "@/lib/api/client";
import { duration, paragraphs, plural } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getCourses()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourse(slug);
  if (!course) return missing;
  return { title: course.title, description: course.summary, alternates: { canonical: `/courses/${slug}` } };
}

export default async function CoursePage({ params }: Props) {
  const { slug } = await params;
  const [course, courses, { site }] = await Promise.all([getCourse(slug), getCourses(), getProfile()]);
  // An error inside Suspense keeps the HTML around it, so the 404 page also shows without JavaScript.
  if (!course) return <Suspense fallback={<NotFoundPage />}><Missing /></Suspense>;
  const [description, ...more] = paragraphs(course.description);
  const taught = course.modules.filter((week) => week.lessons.length > 0);

  return (
    <div className="page pt-6 pb-18 md:pt-8 md:pb-24">
      <div className="course cols">
        <div className="course-head lg:col-span-9">
          <Link href="/courses" className="inline-flex min-h-11 items-center">All courses</Link>
          <h1 className="type-title mt-2">{course.title}</h1>
          <p className="type-opening mt-6 max-w-[58ch]">{description}</p>
          {more.map((text, index) => <p key={index} className="read mt-4">{text}</p>)}
        </div>

        <aside className="course-side" aria-label="Price and course facts">
          <div className="course-sticky">
            <Price course={course} />
            <a href="#ask" className="button mt-5">Ask about this course</a>
            <p className="type-small mt-2">You pay nothing on this site.</p>
            <CourseFacts course={course} disclaimer={site.short_disclaimer} className="mt-8 hidden lg:block" />
          </div>
        </aside>

        <div className="lg:col-span-9">
          <section className="mt-12 md:mt-18" aria-labelledby="lessons-title">
            <h2 id="lessons-title" className="type-section tabular">
              {taught.length ? `${plural(course.lesson_count, "lesson")}, ${duration(course.total_minutes)}` : "Syllabus"}
            </h2>
            {taught.length ? (
              <>
                <p className="mt-3 mb-8">Each bar is one lesson. Its height is how long it takes.</p>
                <LessonChart
                  weeks={course.modules.map(({ slug: week, week_number, title, lessons }) => ({
                    slug: week, number: week_number, title,
                    lessons: lessons.map(({ kind, duration_minutes }) => ({ kind, duration_minutes })),
                  }))}
                />
                <Syllabus
                  weeks={course.modules.map((week) => ({
                    slug: week.slug, number: week.week_number, title: week.title,
                    facts: `${plural(week.lessons.length, "lesson")}, ${duration(week.lessons.reduce((sum, lesson) => sum + lesson.duration_minutes, 0))}`,
                    panel: <LessonList summary={week.summary} lessons={week.lessons} />,
                  }))}
                />
              </>
            ) : (
              <p className="mt-4">The syllabus is being prepared. <a href="#ask">Ask for the outline.</a></p>
            )}
          </section>
          <CourseFacts course={course} disclaimer={site.short_disclaimer} className="mt-12 lg:hidden" across />

          {course.outcomes.length ? (
            <section className="section" aria-labelledby="outcomes-title">
              <h2 id="outcomes-title" className="type-section">What you will be able to do</h2>
              <ul className="mt-8 grid gap-x-6 md:grid-cols-2">
                {course.outcomes.map((text, index) => <li key={index} className="type-item border-t border-rule pt-4 pb-6">{text}</li>)}
              </ul>
            </section>
          ) : null}

          <div className="section grid gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-[4fr_4fr_1fr]">
            <TextList title="Who it is for" items={course.who_for} />
            <TextList title={<span className="highlight">Who it is not for</span>} items={course.who_not_for} />
          </div>

          <div className="section grid gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-[5fr_4fr]">
            <section aria-labelledby="study-title">
              <h2 id="study-title" className="type-section">How you study</h2>
              <p className="type-lead mt-4">{course.format}</p>
              <Bullets items={course.format_details} />
            </section>
            <section aria-labelledby="before-title">
              <h2 id="before-title" className="type-section">Before you start</h2>
              <p className="read mt-4">{course.prerequisites}</p>
            </section>
          </div>
          {course.faqs.length ? (
            <section className="section" aria-labelledby="questions-title">
              <h2 id="questions-title" className="type-section mb-6">Questions about this course</h2>
              <FaqList faqs={course.faqs} />
            </section>
          ) : null}
        </div>
      </div>

      <section id="ask" className="section scroll-mt-6 border-t border-rule pt-12" aria-label="Ask about this course">
        <EnquirySection
          heading={<h2 className="type-section">Ask about this course</h2>}
          courses={courses} selected={course.slug} site={site}
        />
      </section>
    </div>
  );
}

function Missing(): never {
  notFound();
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="bullets read mt-4">
      {items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  );
}

function TextList({ title, items }: { title: ReactNode; items: string[] }) {
  if (!items.length) return null;
  return (
    <section>
      <h2 className="type-section">{title}</h2>
      <Bullets items={items} />
    </section>
  );
}
