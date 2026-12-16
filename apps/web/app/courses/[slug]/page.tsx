import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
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
  if (!course) return {};
  return { title: course.title, description: course.summary, alternates: { canonical: `/courses/${slug}` } };
}

export default async function CoursePage({ params }: Props) {
  const { slug } = await params;
  const [course, courses, { site }] = await Promise.all([getCourse(slug), getCourses(), getProfile()]);
  if (!course) notFound();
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
            <CourseFacts course={course} className="mt-8 hidden border-t border-rule pt-6 lg:block" />
          </div>
        </aside>

        <div className="lg:col-span-9">
          {taught.length ? (
            <section className="mt-12 md:mt-18" aria-labelledby="chart-title">
              <h2 id="chart-title" className="type-section tabular">
                {plural(course.lesson_count, "lesson")}, {duration(course.total_minutes)}
              </h2>
              <p className="mt-3 mb-8">Each bar is one lesson. Its height is how long it takes.</p>
              <LessonChart
                weeks={course.modules.map(({ slug: week, week_number, title, lessons }) => ({
                  slug: week, number: week_number, title,
                  lessons: lessons.map(({ kind, duration_minutes }) => ({ kind, duration_minutes })),
                }))}
              />
            </section>
          ) : null}
          <CourseFacts course={course} className="mt-8 border-y border-rule py-5 lg:hidden" across />

          <div className="section grid gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-[4fr_4fr_1fr]">
            <TextList title="Who it is for" items={course.who_for} />
            <TextList title={<span className="highlight">Who it is not for</span>} items={course.who_not_for} />
          </div>
          <TextList title="What you will be able to do" items={course.outcomes} className="section" />

          <section id="syllabus" className="section" aria-labelledby="syllabus-title">
            <h2 id="syllabus-title" className="type-section">Syllabus</h2>
            {course.modules.length ? (
              <Syllabus
                weeks={course.modules.map((week) => ({
                  slug: week.slug, number: week.week_number, title: week.title,
                  facts: `${plural(week.lessons.length, "lesson")}, ${duration(week.lessons.reduce((sum, lesson) => sum + lesson.duration_minutes, 0))}`,
                  panel: <LessonList summary={week.summary} lessons={week.lessons} />,
                }))}
              />
            ) : (
              <p className="mt-4">The syllabus is being prepared. <a href="#ask">Ask for the outline.</a></p>
            )}
          </section>

          <section className="section" aria-labelledby="study-title">
            <h2 id="study-title" className="type-section">How you study</h2>
            <p className="type-lead mt-4">{course.format}</p>
            <Bullets items={course.format_details} />
          </section>
          <section className="section" aria-labelledby="before-title">
            <h2 id="before-title" className="type-section">Before you start</h2>
            <p className="read mt-4">{course.prerequisites}</p>
          </section>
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
      <p className="read mt-12">{site.short_disclaimer}</p>
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="bullets read mt-4">
      {items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  );
}

function TextList({ title, items, className = "" }: { title: ReactNode; items: string[]; className?: string }) {
  if (!items.length) return null;
  return (
    <section className={className}>
      <h2 className="type-section">{title}</h2>
      <Bullets items={items} />
    </section>
  );
}
