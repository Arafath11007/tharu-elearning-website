"use client";

import { marketDay } from "@/lib/schedule";
import { useNow } from "@/lib/use-now";
import { percent } from "./candle-chart";

const place = ({ start, end }: { start: number; end: number }) => ({ left: percent((start / 1440) * 100), width: percent(((end - start) / 1440) * 100) });

/** Both markets open and close. The line for the form does not. The text above says so in words. */
export function DayBand({ renderedAt }: { renderedAt: number }) {
  const { india, us } = marketDay(useNow() ?? renderedAt);
  return (
    <div className="day-band" aria-hidden="true">
      <span>6 am</span><span>6 pm</span>
      <i style={place(india)}>Mumbai</i><i style={place(us)}>New York</i>
      <p>This form, any hour</p>
    </div>
  );
}
