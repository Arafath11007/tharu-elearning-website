import type { Metadata } from "next";
import Link from "next/link";
import { MissingCandle } from "@/components/missing-candle";

export const metadata: Metadata = { title: "This page is missing" };

export default function NotFound() {
  return (
    <div className="graph-paper">
      <div className="page pt-12 pb-18 md:pt-18 md:pb-24">
        <MissingCandle />
        <h1 className="type-title mt-12">This page is missing</h1>
        <p className="type-lead mt-4">The address may be wrong, or the page may have moved.</p>
        <p className="mt-4 flex flex-wrap items-center gap-x-8">
          <Link href="/courses" className="standalone">See the courses</Link>
          <Link href="/" className="standalone">Go to the home page</Link>
        </p>
      </div>
    </div>
  );
}
