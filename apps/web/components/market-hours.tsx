"use client";

import { noBreak } from "@/lib/format";
import { marketDay } from "@/lib/schedule";
import { useNow } from "@/lib/use-now";
import { percent } from "./candle-chart";

const HALF = 720;
/** Percent of a half within which the label at its middle would touch the time now */
const CLEAR = 9;

export function MarketHours({ renderedAt }: { renderedAt: number }) {
  const now = useNow();
  const { at, closed, clock, india, us } = marketDay(now ?? renderedAt);
  const left = ((at % HALF) / HALF) * 100;
  const bar = (start: number, end: number) => ({ left: percent((start / HALF) * 100), width: percent(((end - start) / HALF) * 100) });

  const marker = (night: boolean) =>
    now !== null && at >= HALF === night ? (
      <div className="time-now" data-end={left > 78 ? "" : undefined} style={{ left: percent(left) }}><b><span>{noBreak(clock)} now</span></b></div>
    ) : null;
  const middle = (night: boolean, text: string) => (
    <span style={{ left: "50%" }} data-hidden={marker(night) && Math.abs(left - 50) < CLEAR ? "" : undefined}>{text}</span>
  );

  return (
    <section className="hours" aria-labelledby="hours-title">
      <h2 id="hours-title" className="sr-only">Market hours in India time</h2>
      <div className="half half-day">
        <div>
          <h3>Mumbai opens at {noBreak(india.opens)}.</h3>
          <p>
            Regular hours of NSE and BSE, the main Indian stock exchanges. All times here are Indian time.
            {now !== null && closed ? " Both markets are closed today. These are the usual hours for Monday." : ""}
          </p>
        </div>
        <div className="rail">
          <span>6 am</span>{middle(false, "12 pm")}
          <div className="session" style={bar(india.start, india.end)}>{noBreak(india.text)}</div>
          {marker(false)}
        </div>
      </div>
      <div className="half half-night on-ink">
        <div>
          <h3>New York opens at {noBreak(us.opens)}.</h3>
          <p>
            Regular hours of NYSE and Nasdaq, the main US stock exchanges. New York changes its clocks and India does not,
            so this moves by an hour twice a year.
          </p>
        </div>
        <div className="rail">
          <span>6 pm</span>{middle(true, "12 am")}
          <div className="session" style={bar(us.start - HALF, us.end - HALF)}>{noBreak(us.text)}</div>
          {marker(true)}
        </div>
      </div>
      <p className="hours-note page">
        These are market hours, not class hours. Most lessons are recorded, so study when it suits you. Exchange holidays are not shown.
      </p>
    </section>
  );
}
