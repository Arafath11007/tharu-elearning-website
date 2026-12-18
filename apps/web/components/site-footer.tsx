import Link from "next/link";
import type { CourseSummary, Profile } from "@/lib/api/client";
import { hasRecord } from "@/lib/record";
import { LogoMark } from "./icons";

export function SiteFooter({ profile, courses }: { profile: Profile; courses: CourseSummary[] }) {
  const { site } = profile;
  const columns = [
    { title: "Courses", links: courses.map((course) => [`/courses/${course.slug}`, course.title]) },
    {
      title: profile.name,
      links: [
        ["/about", "About"],
        ...(hasRecord(profile) ? [["/about#record", "Experience and certificates"]] : []),
        ["/about#week", `${profile.name}'s week`],
        ["/contact", "Ask a question"],
      ],
    },
    { title: "Legal", links: [["/disclaimer", "Disclaimer"], ["/privacy", "Privacy"], ["/terms", "Terms"], ["/refunds", "Refunds"]] },
  ].filter(({ links }) => links.length);

  return (
    <footer className="on-ink">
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
