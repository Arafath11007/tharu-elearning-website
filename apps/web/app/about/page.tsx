import type { Metadata } from "next";
import Link from "next/link";
import { RuleDrawing } from "@/components/rule-drawing";
import { TeacherRecord } from "@/components/record";
import { TeacherPhoto } from "@/components/teacher-photo";
import { TeacherWeek } from "@/components/teacher-week";
import { getProfile } from "@/lib/api/client";
import { paragraphs } from "@/lib/format";
import { renderTime } from "@/lib/now";
import { ABOUT_HEADING } from "@/lib/site";

export const metadata: Metadata = {
  title: "About Rajesh",
  description: "Rajesh's story, experience and method, and when students can reach him live.",
  alternates: { canonical: "/about" },
};

export default async function About() {
  const profile = await getProfile();
  const [opening, ...story] = paragraphs(profile.story);
  const now = renderTime();
  return (
    <>
      <div className="page-head panel on-turmeric page" data-head="">
        <h1 className="type-page">{ABOUT_HEADING.map((line) => <span key={line} className="block">{line} </span>)}</h1>
      </div>
      <RuleDrawing />

      <section className="teacher teacher-story page band" aria-labelledby="story">
        <div className="teacher-portrait"><TeacherPhoto {...profile} sizes="(min-width: 1024px) 320px, 272px" /></div>
        <div>
          <h2 id="story" className="sr-only">His story</h2>
          <p className="teacher-quote">{opening}</p>
          <p className="mt-5 font-semibold">{profile.name}, trader and teacher</p>
          <div className="mt-10 max-w-[38em] space-y-5">{story.map((text, index) => <p key={index}>{text}</p>)}</div>
          <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-x-8">
            <a href="#record" className="standalone">Experience and certificates</a>
            {profile.approach.length ? <a href="#rules" className="standalone">How he decides</a> : null}
            <a href="#week" className="standalone">His week</a>
          </nav>
        </div>
      </section>

      <TeacherRecord profile={profile} now={now} />

      {profile.approach.length ? (
        <section id="rules" className="rules panel on-turmeric page band" aria-labelledby="rules-title">
          <h2 id="rules-title" className="type-display">How he decides</h2>
          <ul>{profile.approach.map((point) => <li key={point.title}><h3>{point.title}</h3><p>{point.body}</p></li>)}</ul>
        </section>
      ) : null}

      <TeacherWeek name={profile.name} schedule={profile.schedule} renderedAt={now} />

      <div className="on-ink page">
        <div className="vision">
          <section aria-labelledby="vision-title"><h2 id="vision-title">Vision</h2><p>{profile.vision}</p></section>
          <section aria-labelledby="mission-title"><h2 id="mission-title">Mission</h2><p className="type-lead">{profile.mission}</p></section>
        </div>
        <section className="next-step" aria-labelledby="next-title">
          <div>
            <h2 id="next-title">Learn the rule on a chart.</h2>
            <p className="mt-4 text-ink-soft">Every course lists its lessons and price, so you can read before you ask.</p>
          </div>
          <p className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/courses" className="button">See the courses</Link>
            <Link href="/contact" className="standalone">Ask a question</Link>
          </p>
        </section>
      </div>
    </>
  );
}
