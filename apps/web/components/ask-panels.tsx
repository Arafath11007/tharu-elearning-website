import type { ReactNode } from "react";
import type { CourseSummary, Profile } from "@/lib/api/client";
import { marketGrounds } from "@/lib/courses";
import { EnquiryForm } from "./enquiry-form";

const STEPS = [
  "You send this form. It is not an order, and you pay nothing here.",
  "Rajesh reads it and replies by email. He answers your question and explains how to join, how to pay and how you get the lessons.",
  "You decide. If the course does not suit you, do nothing.",
];

type Props = { heading: ReactNode; note?: string; market?: CourseSummary["market"]; courses: { slug: string; title: string }[]; selected?: string; site: Profile["site"] };

/** What happens after sending, beside the form. The steps stay in view while a long form scrolls. */
export function AskPanels({ heading, note, market = "india", courses, selected, site }: Props) {
  return (
    <div className="ask duo">
      <div className={marketGrounds(market).left}>
        <div className="ask-steps">
          {heading}
          <ol>{STEPS.map((step, index) => <li key={index}><b aria-hidden="true">{index + 1}</b><span>{step}</span></li>)}</ol>
          {site.contact_email || site.contact_phone ? (
            <p className="mt-4 flex flex-wrap gap-x-8">
              {site.contact_email ? <a className="standalone" href={`mailto:${site.contact_email}`}>{site.contact_email}</a> : null}
              {site.contact_phone ? <a className="standalone" href={`tel:${site.contact_phone.replace(/[^\d+]/g, "")}`}>{site.contact_phone}</a> : null}
            </p>
          ) : null}
          {note ? <p className="risk-note mt-6">{note}</p> : null}
        </div>
      </div>
      <div className="panel">
        <EnquiryForm courses={courses.map(({ slug, title }) => ({ slug, title }))} selected={selected} contactEmail={site.contact_email} />
      </div>
    </div>
  );
}
