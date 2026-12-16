import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { LEGAL } from "@/content/legal";

export const metadata: Metadata = {
  title: LEGAL.privacy.title,
  description: "What EduFex stores when you send an enquiry, why, and how to have it deleted.",
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  return <LegalPage text={LEGAL.privacy} />;
}
