import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { LEGAL } from "@/content/legal";

export const metadata: Metadata = {
  title: LEGAL.disclaimer.title,
  description: "What EduFex teaches, what it does not promise, and the risk of trading.",
  alternates: { canonical: "/disclaimer" },
};

export default function Disclaimer() {
  return <LegalPage text={LEGAL.disclaimer} />;
}
