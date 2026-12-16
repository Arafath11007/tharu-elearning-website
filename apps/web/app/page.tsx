import Link from "next/link";
import { Chart } from "@/components/chart";
import { ChartReplay } from "@/components/chart-replay";
import { FaqList } from "@/components/faq-list";
import { LearningPath } from "@/components/learning-path";
import { TeacherPhoto } from "@/components/teacher-photo";
import { Testimonials } from "@/components/testimonials";
import { getCourseDetails, getFaqs, getProfile } from "@/lib/api/client";
import { EXAMPLES } from "@/lib/chart";
import { paragraphs, plural } from "@/lib/format";

export const metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const [profile, courses, faqs] = await Promise.all([getProfile(), getCourseDetails(), getFaqs()]);
  const facts = [
    ["Experience", profile.years_trading ? `${plural(profile.years_trading, "year")} of trading` : null],
    ["Markets", profile.markets.map((market) => market.title).join(", ")],
    ["First rule", profile.approach[0]?.title],
  ];
  return (
    <>
      <div className="graph-paper pb-12">
        <div className="page pt-10 md:pt-18">
          <div className="cols">
            <h1 className="type-display lg:col-span-8">{profile.headline}</h1>
            <p className="type-lead mt-6 max-w-[40ch] md:max-w-[60ch] lg:col-span-4 lg:mt-0 lg:self-end">{profile.short_bio}</p>
            <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 lg:col-start-9 lg:col-span-4">
              <Link href="/courses" className="button">See the courses</Link>
              <Link href="/contact" className="standalone">Ask a question</Link>
            </p>
          </div>
          <div className="mt-14 md:mt-18">
            <ChartReplay />
          </div>
        </div>
      </div>

      <section className="page mt-6 md:mt-12" aria-labelledby="teacher-title">
        <div className="cols">
          <div className="max-w-60 md:col-span-3 md:max-w-none lg:col-span-4">
            <TeacherPhoto {...profile} sizes="(min-width: 1024px) 408px, (min-width: 768px) 255px, 240px" />
          </div>
          <div className="mt-8 md:col-start-4 md:col-span-5 md:mt-0 lg:col-start-6 lg:col-span-7">
            <h2 id="teacher-title" className="type-section">Who is teaching</h2>
            <p className="type-lead read mt-6">{paragraphs(profile.story)[0]}</p>
            <dl className="teacher-facts mt-8">
              {facts.map(([label, value]) => (value ? <div key={label}><dt>{label}</dt><dd className="type-item">{value}</dd></div> : null))}
              {courses.length ? (
                <div>
                  <dt>Teaches</dt>
                  <dd>
                    <ul>
                      {courses.map((course) => (
                        <li key={course.slug}><Link href={`/courses/${course.slug}`} className="inline-flex min-h-11 items-center">{course.title}</Link></li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ) : null}
            </dl>
            <p className="mt-4 flex flex-wrap gap-x-8">
              <Link href="/about" className="standalone">Read Rajesh&apos;s story</Link>
              <Link href="/about#record" className="standalone">See his experience and certificates</Link>
            </p>
          </div>
        </div>
      </section>

      {courses.length ? <LearningPath courses={courses} /> : null}

      {profile.class_steps.length ? (
        <section className="section page" aria-labelledby="class-title">
          <h2 id="class-title" className="type-section">How a course works</h2>
          <div className="cols mt-8">
            <figure className="lg:col-span-7">
              <div className="stopped relative">
                <Chart example={EXAMPLES.india} day={10} marks={false} />
                <p className="stopped-question">What would you do next?</p>
              </div>
              <figcaption className="type-small read mt-3 text-ink-muted">
                Lessons use historical charts with the later days hidden. You plan the trade first, then see what happened.
                This one is an illustrative example with synthetic prices.
              </figcaption>
            </figure>
            <ol className="mt-10 grid gap-8 md:grid-cols-2 lg:col-start-9 lg:col-span-4 lg:mt-0 lg:grid-cols-1">
              {profile.class_steps.map((step) => (
                <li key={step.title}>
                  <h3 className="type-item">{step.title}</h3>
                  <p className="mt-1">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}

      <Testimonials items={profile.testimonials} />

      {faqs.length ? (
        <section className="section page" aria-labelledby="faq-title">
          <div className="cols">
            <h2 id="faq-title" className="type-section lg:col-span-4">Common questions</h2>
            <div className="mt-6 lg:col-start-5 lg:col-span-8 lg:mt-0"><FaqList faqs={faqs} /></div>
          </div>
        </section>
      ) : null}

      <section className="section on-ink bg-ink text-paper" aria-labelledby="ask-title">
        <div className="page flex flex-wrap items-end justify-between gap-8 pt-18 pb-6 md:pt-24">
          <div>
            <h2 id="ask-title" className="type-section">Not sure where to start?</h2>
            <p className="type-lead read mt-4">Tell Rajesh what you already know and what confuses you. He replies by email.</p>
          </div>
          <Link href="/contact" className="button button-on-ink">Ask Rajesh a question</Link>
        </div>
      </section>
    </>
  );
}
