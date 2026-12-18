import type { Metadata } from "next";
import Link from "next/link";
import { InventedLine } from "@/components/invented-line";
import { NewYorkOpens } from "@/components/new-york-opens";
import { MUMBAI_CLOSE } from "@/lib/lines";
import { renderTime } from "@/lib/now";

export const metadata: Metadata = { title: "This page is missing" };

/** The gap between the two sessions */
export default function NotFound() {
  const now = renderTime();
  return (
    <div className="gap-page" data-no-loader="">
      <div className="panel on-turmeric" aria-hidden="true"><InventedLine line={MUMBAI_CLOSE} /><b>3:30&nbsp;pm</b></div>
      <div className="gap-message">
        <h1 className="type-page-long">This page is missing</h1>
        <p className="mt-4">The address may be wrong, or the page may have moved.</p>
        <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link href="/courses" className="button">See the courses</Link>
          <Link href="/" className="standalone">Go to the home page</Link>
        </p>
        <p className="type-small mt-8 max-w-[34em] text-mute">
          After Mumbai closes at 3:30&nbsp;pm and before New York opens at <NewYorkOpens renderedAt={now} />, neither regular session is running.
        </p>
      </div>
      <div className="panel on-ink" aria-hidden="true"><b><NewYorkOpens renderedAt={now} /></b></div>
    </div>
  );
}
