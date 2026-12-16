import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { LEGAL } from "@/content/legal";

export const metadata: Metadata = {
  title: LEGAL.refunds.title,
  description: "This site takes no payments. How refunds for courses will work.",
  alternates: { canonical: "/refunds" },
};

export default function Refunds() {
  return <LegalPage text={LEGAL.refunds} />;
}
