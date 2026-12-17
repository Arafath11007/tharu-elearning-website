import type { Profile } from "@/lib/api/client";
import { EnquiryForm } from "./enquiry-form";

const STEPS = [
  "You send this form. It is not an order, and you pay nothing here.",
  "Rajesh reads it and replies by email. He answers your question and explains how to join, how to pay and how you get the lessons.",
  "You decide. If the course does not suit you, do nothing.",
];

type Props = { heading: React.ReactNode; lead?: string; courses: { slug: string; title: string }[]; selected?: string; site: Profile["site"] };

/** What happens after sending comes before the form, on Contact and on every course page. */
export function EnquirySection({ heading, lead, courses, selected, site }: Props) {
  return (
    <div className="enquiry cols">
      <div className="md:col-span-8 lg:col-span-4">
        {heading}
        {lead ? <p className="type-lead mt-4">{lead}</p> : null}
        <ol className="read mt-6 space-y-4">
          {STEPS.map((step, index) => (
            <li key={index} className="enquiry-step">
              <span className="step-number mt-0.5" aria-hidden="true">{index + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        {site.contact_email || site.contact_phone ? (
          <ul className="mt-6">
            {site.contact_email ? <li><a className="inline-flex min-h-11 items-center" href={`mailto:${site.contact_email}`}>{site.contact_email}</a></li> : null}
            {site.contact_phone ? <li><a className="inline-flex min-h-11 items-center" href={`tel:${site.contact_phone.replace(/[^\d+]/g, "")}`}>{site.contact_phone}</a></li> : null}
          </ul>
        ) : null}
      </div>
      <div className="mt-10 lg:col-start-6 lg:col-span-6 lg:mt-2">
        <EnquiryForm courses={courses.map(({ slug, title }) => ({ slug, title }))} selected={selected} contactEmail={site.contact_email} />
      </div>
    </div>
  );
}
