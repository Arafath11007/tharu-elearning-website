import Link from "next/link";
import type { ScheduleBlock } from "@/lib/api/client";
import { noBreak } from "@/lib/format";
import { isLive, weeklyLine } from "@/lib/schedule";
import { Disclosure } from "./disclosure";
import { NextLive } from "./next-live";
import { TeachingWeek, WeekAsText } from "./teaching-week";

export function LiveHours({ schedule, renderedAt }: { schedule: ScheduleBlock[]; renderedAt: number }) {
  const published = schedule.length > 0;
  const live = schedule.filter(isLive);
  const real = live.filter((block) => !block.is_placeholder);

  return (
    <section id="timetable" className="section page scroll-mt-6" aria-labelledby="timetable-title">
      <h2 id="timetable-title" className="type-section">
        {published ? "When you can reach Rajesh live" : "Market hours in India time"}
      </h2>
      {published ? (
        <div className="cols mt-8 gap-y-6">
          <div className="lg:col-span-8">
            {real.length ? (
              <>
                <h3 className="type-item">Next live session</h3>
                <NextLive schedule={real} />
                <p className="tabular mt-4">Every week: {noBreak(weeklyLine(real))}.</p>
              </>
            ) : (
              <>
                <h3 className="type-item">{live.length ? "Live hours are not set yet" : "No live hours are listed."}</h3>
                <p className="read mt-2">
                  {live.length ? "The week below shows example hours only. " : ""}Ask a question and Rajesh replies by email.
                </p>
              </>
            )}
          </div>
          <div className="lg:col-span-4 lg:self-end">
            <p>Live sessions are for students on a course that includes them.</p>
            <p>Not a student yet? <Link href="/contact" className="inline-flex min-h-11 items-center">Ask a question</Link></p>
          </div>
        </div>
      ) : (
        <p className="read mt-4">
          Rajesh&apos;s own hours are not published yet. <Link href="/contact">Ask a question</Link> and he replies by email.
        </p>
      )}
      <TeachingWeek schedule={schedule} renderedAt={renderedAt} />
      <Disclosure title="Read the whole week as text" className="mt-4">
        <WeekAsText schedule={schedule} renderedAt={renderedAt} />
      </Disclosure>
    </section>
  );
}
