import type { Metadata } from "next";
import { AskPanels } from "@/components/ask-panels";
import { DayBand } from "@/components/day-band";
import { getCourses, getProfile } from "@/lib/api/client";
import { renderTime } from "@/lib/now";

const LEAD = "Tell Rajesh what you already know and what confuses you. He replies by email.";

export const metadata: Metadata = { title: "Ask Rajesh a question", description: LEAD, alternates: { canonical: "/contact" } };

export default async function Contact() {
  const [courses, { site }] = await Promise.all([getCourses(), getProfile()]);
  return (
    <>
      <div className="page-head panel on-turmeric page" data-head="">
        <h1 className="type-page-long">Ask Rajesh a question</h1>
        <p className="type-lead max-w-[32em]">Write at any hour. {LEAD}</p>
      </div>
      <DayBand renderedAt={renderTime()} />
      <AskPanels heading={<h2 className="type-section">What happens next</h2>} courses={courses} site={site} />
    </>
  );
}
