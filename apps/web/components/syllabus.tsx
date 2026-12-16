"use client";

import { type ReactNode, useEffect, useState } from "react";
import { onOpenWeek } from "@/lib/open-week";
import { DisclosureIcon } from "./disclosure";

export type SyllabusWeek = { slug: string; number: number; title: string; facts: string; panel: ReactNode };

export function Syllabus({ weeks }: { weeks: SyllabusWeek[] }) {
  const [open, setOpen] = useState<string[]>(() => weeks.slice(0, 1).map((week) => week.slug));
  // Weeks opened by the visitor fade in. The first one is simply there.
  const [touched, setTouched] = useState(false);
  const all = open.length === weeks.length;

  useEffect(() => {
    const show = (slug: string) => {
      setTouched(true);
      setOpen((now) => (now.includes(slug) ? now : [...now, slug]));
      requestAnimationFrame(() => {
        const button = document.getElementById(`${slug}-button`);
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        button?.focus({ preventScroll: true });
        document.getElementById(slug)?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
      });
    };
    const linked = location.hash.slice(1);
    if (weeks.some((week) => week.slug === linked)) show(linked);
    return onOpenWeek(show);
  }, [weeks]);

  function toggle(slug: string) {
    setTouched(true);
    setOpen((now) => (now.includes(slug) ? now.filter((other) => other !== slug) : [...now, slug]));
  }

  return (
    <>
      <button
        type="button" className="text-button standalone needs-js"
        onClick={() => {
          setTouched(true);
          setOpen(all ? [] : weeks.map((week) => week.slug));
        }}
      >
        {all ? "Close all weeks" : "Open all weeks"}
      </button>
      <div className="border-b border-rule">
        {weeks.map((week) => {
          const isOpen = open.includes(week.slug);
          return (
            <section key={week.slug} id={week.slug} className="scroll-mt-4 border-t border-rule" aria-labelledby={`${week.slug}-button`}>
              <h3>
                <button
                  type="button" id={`${week.slug}-button`} aria-expanded={isOpen} aria-controls={`${week.slug}-lessons`}
                  className="grid w-full grid-cols-[16px_minmax(0,1fr)] gap-x-4 py-4 text-left hover:bg-cobalt-wash md:grid-cols-[16px_minmax(0,1fr)_auto]"
                  onClick={() => toggle(week.slug)}
                >
                  <span className="pt-1.5"><DisclosureIcon /></span>
                  <span className="type-item"><span className="text-ink-muted">Week {week.number}</span> {week.title}</span>
                  <span className="tabular col-start-2 md:col-start-3">{week.facts}</span>
                </button>
              </h3>
              <div
                id={`${week.slug}-lessons`} hidden={!isOpen}
                className="week-panel fade-open pb-6" data-opened={touched && isOpen ? "" : undefined}
              >
                {week.panel}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
