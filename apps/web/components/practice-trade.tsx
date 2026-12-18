"use client";

import { type PointerEvent, useId, useState } from "react";
import { DAYS, EXAMPLES, type Example, outcome, priceTop, sharesFor } from "@/lib/chart";
import type { Market } from "@/lib/companies";
import { money } from "@/lib/format";
import { Candles, Ticks, WIDTHS, dayLeft, percent } from "./candle-chart";

const LEAD = { narrow: 8, wide: 44 };
const SIDES: { market: Market; label: string }[] = [{ market: "india", label: "India" }, { market: "us", label: "US" }];

const price = ({ currency }: Example, amount: number) => money(amount, currency, Number.isInteger(amount) ? 0 : 2);

/** The visitor places the stop-loss, sees how many shares it allows, then uncovers what happened. */
export function PracticeTrade() {
  const id = useId();
  const [market, setMarket] = useState<Market>("india");
  const [stops, setStops] = useState<Record<Market, number>>({ india: EXAMPLES.india.stop.price, us: EXAMPLES.us.stop.price });
  const [open, setOpen] = useState(false);

  const example = EXAMPLES[market];
  const stop = stops[market];
  const shares = sharesFor(example, stop);
  const loss = shares * (example.entry.price - stop);
  const place = (to: number) => setStops({ ...stops, [market]: Math.min(example.stop.high, Math.max(example.stop.low, Math.round(to))) });

  return (
    <>
      <div className="trade on-ink-deep" data-once="">
        <div className="trade-head">
          <p><b className="block font-semibold">{example.name}, an invented company</b><span>Illustrative example, not a recommendation</span></p>
          <fieldset className="switch needs-js">
            <legend className="sr-only">Example trade</legend>
            {SIDES.map((side) => (
              <label key={side.market}>
                <input
                  type="radio" name="example" value={side.market} checked={market === side.market}
                  onChange={() => {
                    setMarket(side.market);
                    setOpen(false);
                  }}
                />
                {side.label}
              </label>
            ))}
          </fieldset>
        </div>

        <div className="trade-chart" aria-hidden="true">
          {WIDTHS.map((width) => <View key={width} width={width} market={market} stop={stop} open={open} onPlace={place} />)}
        </div>

        <div className="trade-side">
          <div className="needs-js">
            <label htmlFor={`${id}stop`}>Your stop-loss <output className="figure" htmlFor={`${id}stop`}>{price(example, stop)}</output></label>
            <input
              id={`${id}stop`} type="range" className="stop-slider" min={example.stop.low} max={example.stop.high} step={1} value={stop} disabled={open}
              onChange={(event) => place(Number(event.target.value))}
              aria-valuetext={`${price(example, stop)}, ${price(example, example.entry.price - stop)} below the buying price`}
            />
          </div>
          <dl>
            <div><dt>Number of shares</dt><dd className="figure">{shares}</dd></div>
            <div><dt>Planned loss</dt><dd className="figure">{price(example, loss)}</dd></div>
          </dl>
          <div className="trade-words needs-js" aria-live="polite">
            {open ? <Result example={example} stop={stop} shares={shares} /> : <Plan example={example} stop={stop} shares={shares} />}
          </div>
          <div className="only-without-js space-y-4">
            <Plan example={example} stop={stop} shares={shares} />
            <Result example={example} stop={stop} shares={shares} />
          </div>
          <button type="button" className="button needs-js" onClick={() => setOpen(!open)}>
            {open ? "Cover the days and try again" : `Uncover the next ${DAYS - example.entry.day + 1} days`}
          </button>
        </div>
      </div>
      <p className="type-small mt-5 max-w-[75ch] text-ink-soft">
        Invented prices. Charges and tax are left out. The {price(example, example.riskLimit)} limit is{" "}
        {(example.riskLimit / example.account) * 100}% of an example account of {price(example, example.account)}, not a rule for you. In a fast
        market the sale can happen at a worse price, and the loss can be larger.
      </p>
    </>
  );
}

type TradeProps = { example: Example; stop: number; shares: number };

function Plan({ example, stop, shares }: TradeProps) {
  const { entry, riskLimit, target } = example;
  return (
    <p>
      <strong>The plan: buy at {price(example, entry.price)}.</strong>
      If the price falls to {price(example, stop)}, you sell and lose {price(example, entry.price - stop)} a share. {shares} shares keep that loss
      within {price(example, riskLimit)}, the limit in this example.{target === null ? "" : ` If it rises to ${price(example, target)}, you also sell.`}
    </p>
  );
}

function Result({ example, stop, shares }: TradeProps) {
  const { entry, candles, target } = example;
  const end = outcome(example, stop);
  if (end.by !== "stop") {
    return (
      <p>
        <strong>Sold at {price(example, end.price)} on day {end.day}, the planned exit.</strong>
        This plan worked. The next one may not, and one trade proves nothing.
      </p>
    );
  }
  const loss = shares * (entry.price - end.price);
  const held = shares * (entry.price - candles[DAYS - 1][3]);
  return (
    <p>
      <strong>Sold at {price(example, end.price)} on day {end.day}. {price(example, loss)} lost, as planned.</strong>
      {target !== null
        ? `A stop-loss ${price(example, entry.price - stop)} below the buying price was too close here. An ordinary dip ended the trade.`
        : held === loss
          ? `On day ${DAYS} the price was the same, so selling early made no difference here. You still knew the size of the loss before you began.`
          : `With no stop-loss, the same ${shares} shares held to day ${DAYS} would have lost ${price(example, held)}.`}
    </p>
  );
}

type ViewProps = { width: (typeof WIDTHS)[number]; market: Market; stop: number; open: boolean; onPlace: (price: number) => void };

function View({ width, market, stop, open, onPlace }: ViewProps) {
  const example = EXAMPLES[market];
  const { axis, entry } = example;
  const lead = LEAD[width];
  const shares = sharesFor(example, stop);
  const end = outcome(example, stop);
  const start = dayLeft(lead, entry.day - 1);
  const top = (at: number) => percent(priceTop(axis, at));
  // The box is as tall as the risk for one share and as wide as the number of shares, so its area is the planned loss.
  const most = sharesFor(example, example.stop.high) * 1.05;

  const drag = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
      const box = event.currentTarget.closest(".drawing")!.getBoundingClientRect();
      onPlace(axis.max - ((event.clientY - box.top) / box.height) * (axis.max - axis.min));
    },
  };

  return (
    <div className={`drawing drawing-${width} trade-view`} data-open={open ? "" : undefined}>
      <Candles market={market} lead={lead} />
      <Ticks axis={axis} near={[entry.price, stop]} />
      <div className="trade-undrawn" style={{ width: `calc(${percent(start)} + 2px)` }} />
      <div className="trade-after" style={{ width: percent(100 - dayLeft(lead, end.day)) }} />
      <div className="cover-clip"><div className="cover" style={{ width: percent(100 - start) }}><p>Days {entry.day} to {DAYS} are covered</p></div></div>
      <div
        className="trade-risk"
        style={{ left: percent(start), top: top(entry.price), width: percent((shares / most) * (100 - start)), height: percent(priceTop(axis, stop) - priceTop(axis, entry.price)) }}
      />
      <span className="trade-risk-label" style={{ left: `calc(${percent(start)} + 0.75rem)`, top: top(stop) }}>
        {shares} shares{width === "wide" ? `, ${price(example, shares * (entry.price - stop))} at risk` : ""}
      </span>
      <div className="level" style={{ top: top(entry.price) }}><span>Buying price</span><b>{entry.price}</b></div>
      <div className="level level-stop" style={{ top: top(stop) }}><span>Stop-loss</span><b>{stop}</b><i className="trade-grip" {...drag} /></div>
      <div className="mark-end trade-end" style={{ left: percent(dayLeft(lead, end.day - 0.5)), top: top(end.price) }} />
    </div>
  );
}
