import type { Metadata } from "next";
import { EnquirySection } from "@/components/enquiry-section";
import { getCourses, getProfile } from "@/lib/api/client";

export const metadata: Metadata = {
  title: "Ask Rajesh a question",
  description: "Tell Rajesh what you already know and what confuses you. He replies by email.",
  alternates: { canonical: "/contact" },
};

export default async function Contact() {
  const [courses, { site }] = await Promise.all([getCourses(), getProfile()]);
  return (
    <div className="page pt-10 pb-18 md:pt-18 md:pb-24">
      <EnquirySection
        heading={<h1 className="type-title">Ask Rajesh a question</h1>}
        lead="Write at any hour. Tell Rajesh what you already know and what confuses you. He replies by email." courses={courses} site={site}
      />
    </div>
  );
}
