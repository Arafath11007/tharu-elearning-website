import type { Metadata } from "next";
import { LiveHours } from "@/components/live-hours";
import { TeacherRecord } from "@/components/record";
import { TeacherPhoto } from "@/components/teacher-photo";
import { getProfile } from "@/lib/api/client";
import { paragraphs } from "@/lib/format";
import { renderTime } from "@/lib/now";

export const metadata: Metadata = {
  title: "About Rajesh",
  description: "How Rajesh trades, what you can check about him, and when students can reach him live.",
  alternates: { canonical: "/about" },
};

export default async function About() {
  const profile = await getProfile();
  const [opening, ...story] = paragraphs(profile.story);
  const now = renderTime();
  const sections = [
    ["#record", "Experience and certificates"],
    ...(profile.approach.length ? [["#approach", "How he trades"]] : []),
    ["#timetable", "Weekly timetable"],
  ];
  return (
    <>
      <div className="page pt-10 md:pt-18">
        <h1 className="type-title">About Rajesh</h1>
        <div className="cols mt-8 md:mt-12">
          <div className="md:col-span-3 lg:col-span-4">
            <TeacherPhoto {...profile} sizes="(min-width: 1024px) 408px, 100vw" eager />
          </div>
          <div className="mt-8 md:col-start-4 md:col-span-5 md:mt-0 lg:col-start-5 lg:col-span-7">
            <p className="type-opening">{opening}</p>
            <div className="lg:mr-[calc(100%/7)]">
              <div className="read mt-6 space-y-5">{story.map((text, index) => <p key={index}>{text}</p>)}</div>
              <nav aria-labelledby="on-page" className="mt-8 border-t border-rule pt-4">
                <h2 id="on-page" className="type-ui">On this page</h2>
                <ul className="flex flex-wrap gap-x-8">
                  {sections.map(([href, label]) => (
                    <li key={href}><a href={href} className="inline-flex min-h-11 items-center">{label}</a></li>
                  ))}
                </ul>
              </nav>
            </div>
          </div>
        </div>
      </div>

      <TeacherRecord profile={profile} now={now} />

      {profile.approach.length ? (
        <section id="approach" className="section page scroll-mt-6" aria-labelledby="approach-title">
          <h2 id="approach-title" className="type-item">How he trades</h2>
          <ul className="mt-6 space-y-12">
            {profile.approach.map((point) => (
              <li key={point.title} className="cols">
                <h3 className="type-section lg:col-span-6">{point.title}</h3>
                <p className="read mt-3 lg:col-start-8 lg:col-span-5 lg:mt-2">{point.body}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {profile.markets.length ? (
        <section className="section page" aria-labelledby="markets-title">
          <h2 id="markets-title" className="type-section">Markets he covers</h2>
          <div className="cols mt-8 gap-y-8">
            {profile.markets.map((market) => (
              <div key={market.market} className="md:col-span-4 lg:col-span-6">
                <h3 className="type-item">{market.title}</h3>
                <p className="read mt-2">{market.body}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <LiveHours schedule={profile.schedule} renderedAt={now} />

      <section className="section page" aria-labelledby="vision-title">
        <div className="cols">
          <h2 id="vision-title" className="type-item">Vision</h2>
          <p className="vision mt-2 lg:col-span-10">{profile.vision}</p>
        </div>
      </section>
      <section className="page mt-12" aria-labelledby="mission-title">
        <div className="cols">
          <div className="lg:col-start-5 lg:col-span-7">
            <h2 id="mission-title" className="type-item">Mission</h2>
            <p className="type-lead mt-2">{profile.mission}</p>
          </div>
        </div>
      </section>
      <div className="section" />
    </>
  );
}
