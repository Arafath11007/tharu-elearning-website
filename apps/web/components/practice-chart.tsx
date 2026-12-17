import { EXAMPLES, outcome, priceTop } from "@/lib/chart";
import type { Market } from "@/lib/companies";
import { money } from "@/lib/format";
import { Candles, Ticks, WIDTHS, dayLeft, percent } from "./candle-chart";

const LEAD = { narrow: 12, wide: 44 };

/**
 * The first screen when the market chart is off or did not load. Both markets are in the page and CSS shows one.
 * The US trade reaches its planned exit, so its end is left out here: nobody is greeted by a winning trade.
 */
export function PracticeChart() {
  return (
    <div className="practice">
      <div className="for-india" role="img" aria-label="Practice chart with invented prices. A buying price, a stop-loss and the day the trade ended are marked."><Marked market="india" /></div>
      <div className="for-us" role="img" aria-label="Practice chart with invented prices. A buying price and a stop-loss are marked."><Marked market="us" /></div>
    </div>
  );
}

function Marked({ market }: { market: Market }) {
  const example = EXAMPLES[market];
  const { axis, entry, stop, currency } = example;
  const end = outcome(example, stop.price);
  return WIDTHS.map((width) => {
    const lead = LEAD[width];
    const line = (from: number, price: number) => {
      const left = dayLeft(lead, from - 1);
      return { left: percent(left), width: percent(dayLeft(lead, end.day) - left), top: percent(priceTop(axis, price)) };
    };
    return (
      <div key={width} className={`drawing drawing-${width}`}>
        <Candles market={market} lead={lead} />
        <Ticks axis={axis} />
        <div className="mark-line mark-entry" style={line(entry.day, entry.price)}><span>Buying price {money(entry.price, currency)}</span></div>
        <div className="mark-line mark-stop" style={line(stop.day, stop.price)}><span>Stop-loss {money(stop.price, currency)}</span></div>
        {end.by === "stop" ? (
          <div className="mark-end" style={{ left: percent(dayLeft(lead, end.day - 0.5)), top: percent(priceTop(axis, end.price)) }} />
        ) : null}
      </div>
    );
  });
}
