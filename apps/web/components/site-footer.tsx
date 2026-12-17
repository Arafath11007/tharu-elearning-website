import Link from "next/link";
import type { CourseSummary, Profile } from "@/lib/api/client";
import { matches } from "@/lib/courses";
import { hasRecord } from "@/lib/record";
import { LogoMark } from "./icons";

const PATHS = [
  { query: "?level=beginner", filter: { level: "beginner", market: null }, title: "I am starting from zero", to: "Beginner courses" },
  { query: "?level=intermediate", filter: { level: "intermediate", market: null }, title: "I can already read a chart", to: "Intermediate courses" },
  { query: "?market=us", filter: { level: null, market: "us" }, title: "I want to learn about US stocks", to: "US market courses" },
] as const;

export function SiteFooter({ profile, courses }: { profile: Profile; courses: CourseSummary[] }) {
  const { site } = profile;
  const paths = PATHS.filter(({ filter }) => courses.some((course) => matches(course, filter)));
  const columns = [
    { title: "Courses", links: courses.map((course) => [`/courses/${course.slug}`, course.title]) },
    {
      title: profile.name,
      links: [
        ["/about", "About"],
        ...(hasRecord(profile) ? [["/about#record", "Experience and certificates"]] : []),
        ["/about#timetable", `${profile.name}'s week`],
        ["/contact", "Ask a question"],
      ],
    },
    { title: "Legal", links: [["/disclaimer", "Disclaimer"], ["/privacy", "Privacy"], ["/terms", "Terms"], ["/refunds", "Refunds"]] },
  ].filter(({ links }) => links.length);

  return (
    <footer className="on-ink">
      <section className="closing page" aria-labelledby="closing-title">
        <div>
          <h2 id="closing-title" className="type-display">Not sure where to start?</h2>
          <p className="type-lead mt-5 mb-7 max-w-[26em] text-ink-soft">Tell Rajesh what you already know and what confuses you. He replies by email.</p>
          <Link href="/contact" className="button">Ask Rajesh a question</Link>
        </div>
        {paths.length ? (
          <ul className="paths">
            {paths.map(({ query, title, to }) => (
              <li key={query}><Link href={`/courses${query}`}><b>{title}</b><span>{to}</span></Link></li>
            ))}
          </ul>
        ) : null}
      </section>
      <div className="footer-columns page">
        <div className="footer-brand">
          <Link href="/" className="logo"><LogoMark />{site.site_name}</Link>
          <p className="text-ink-soft">{site.tagline}</p>
        </div>
        {columns.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <h2>{title}</h2>
            {links.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
          </nav>
        ))}
        <p className="footer-risk">{site.short_disclaimer}</p>
        <p className="footer-year text-ink-soft">© {new Date().getFullYear()} {site.site_name}</p>
      </div>
    </footer>
  );
}
