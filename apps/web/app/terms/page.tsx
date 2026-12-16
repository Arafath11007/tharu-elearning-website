import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { LEGAL } from "@/content/legal";

export const metadata: Metadata = {
  title: LEGAL.terms.title,
  description: "The terms for using this website.",
  alternates: { canonical: "/terms" },
};

export default function Terms() {
  return <LegalPage text={LEGAL.terms} />;
}
