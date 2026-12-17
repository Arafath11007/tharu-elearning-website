import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import NotFoundPage, { metadata as missing } from "@/app/not-found";
import { AskPanels } from "@/components/ask-panels";
import { FaqList } from "@/components/faq-list";
import { LessonChart } from "@/components/lesson-chart";
import { Money } from "@/components/money";
import { Syllabus } from "@/components/syllabus";
import { getCourse, getCourses, getProfile } from "@/lib/api/client";
import { DELIVERY_LABEL, LEVEL_LABEL, MARKET_LABEL, marketGrounds, suggestedPace } from "@/lib/courses";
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
  const grounds = marketGrounds(course.market);
  const facts = [
    { label: "Suggested pace", value: suggestedPace(course), wide: true },
    { label: "How you study", value: DELIVERY_LABEL[course.delivery], wide: true },
    { label: "Level", value: LEVEL_LABEL[course.level] },
    { label: "Market", value: MARKET_LABEL[course.market] },
  ];

  return (
    <>
      <div className="duo" data-head="">
        <div className={`${grounds.left} ${course.market === "us" ? "night-head" : ""}`}>
          <Link href="/courses" className="standalone -mt-3 mb-4 gap-2">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false"><path d="M13 8H3M7 4 3 8l4 4" /></svg>
            All courses
          </Link>
          <h1 className="type-page-long">{course.title}</h1>
          <p className="type-lead mt-6 max-w-[32em]">{description}</p>
          {more.map((text, index) => <p key={index} className="mt-4 max-w-[36em]">{text}</p>)}
        </div>
        <aside className={grounds.right} aria-label="Price and course facts">
          <p><span className="figure course-price"><Money amount={course.price_amount} currency={course.price_currency} /></span> for the full course</p>
          <a href="#ask" className="button mt-6 mb-2.5 w-full">Ask about this course</a>
          <p className="text-(--on-2)">You pay nothing on this site.</p>
          <dl className="facts">{facts.map(({ label, value, wide }) => <div key={label} className={wide ? "wide" : undefined}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <p className="risk-note mt-7 border-t border-(--rule) pt-5 text-(--on-2)">{site.short_disclaimer}</p>
        </aside>
      </div>

      <section className="fit page band" aria-labelledby="fit-title">
        <h2 id="fit-title" className="type-display">Is this course for you?</h2>
        <Suits title="It suits you if" items={course.who_for} mark="M2 9.5l4.5 4.5L16 4" />
        <Suits title="It does not suit you if" items={course.who_not_for} mark="M3 3l12 12M15 3L3 15" ground="on-ink" />
        <div className="fit-before"><h3 className="type-item">Before you start</h3><p className="mt-2 max-w-[40em]">{course.prerequisites}</p></div>
      </section>

      {course.outcomes.length ? (
        <section className="split page band pt-0" aria-labelledby="outcomes-title">
          <h2 id="outcomes-title" className="type-display">What you will learn to do</h2>
          <ul className="outcomes">{course.outcomes.map((text, index) => <li key={index}>{text}</li>)}</ul>
        </section>
      ) : null}

      <section id="lessons" className="on-ink band" aria-labelledby="lessons-title">
        <div className="page">
          {taught.length ? (
            <>
              <div className="band-head">
                <h2 id="lessons-title" className="type-display">{plural(course.lesson_count, "lesson")}, {duration(course.total_minutes)}</h2>
                <p className="text-ink-soft">Each bar is one lesson, and its height is its length. Open a week below to read its lessons.</p>
              </div>
              <LessonChart
                weeks={taught.map(({ slug: week, week_number, lessons }) => ({
                  slug: week, number: week_number, lessons: lessons.map(({ kind, duration_minutes }) => ({ kind, duration_minutes })),
                }))}
              />
              <Syllabus weeks={course.modules} />
            </>
          ) : (
            <>
              <h2 id="lessons-title" className="type-display">Lessons</h2>
              <p className="type-lead mt-5">The lesson list is being prepared. <a href="#ask">Ask Rajesh for the outline.</a></p>
            </>
          )}
        </div>
      </section>

      <section className="study split panel on-turmeric page" aria-labelledby="study-title">
        <h2 id="study-title" className="type-display">How you study</h2>
        <div>
          <p className="font-semibold">{course.format}</p>
          <ul className="mt-4">{course.format_details.map((text, index) => <li key={index}>{text}</li>)}</ul>
        </div>
      </section>

      {course.faqs.length ? (
        <section className="split page band" aria-labelledby="questions-title">
          <h2 id="questions-title" className="type-display">Questions about this course</h2>
          <FaqList faqs={course.faqs} />
        </section>
      ) : null}

      <section id="ask" className="border-t-[1.5px] border-ink" aria-labelledby="ask-title">
        <AskPanels
          heading={<h2 id="ask-title" className="type-display">Ask about this course</h2>} note={site.short_disclaimer} market={course.market}
          courses={courses} selected={course.slug} site={site}
        />
      </section>
    </>
  );
}

function Missing(): never {
  notFound();
}

function Suits({ title, items, mark, ground = "" }: { title: string; items: string[]; mark: string; ground?: string }) {
  if (!items.length) return null;
  return (
    <div className={`fit-list ${ground}`}>
      <h3 className="type-item">{title}</h3>
      <ul>
        {items.map((item, index) => (
          <li key={index}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true" focusable="false"><path d={mark} /></svg>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
