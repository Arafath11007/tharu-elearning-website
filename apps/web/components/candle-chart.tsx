import type { ReactNode } from "react";
import { type Example, DAYS, DAY_WIDTH, LEAD_DAYS, chartPaths, gridPrices, priceTop } from "@/lib/chart";
import type { Market } from "@/lib/companies";

const MARKETS: Market[] = ["india", "us"];

/** The shapes of both invented charts, once for the whole page. Every chart below only refers to them. */
export function ChartShapes() {
  return (
    <svg className="absolute" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        {MARKETS.map((market) => {
          const { grid, volume, wicks, rising, falling } = chartPaths(market);
          return (
            <g key={market}>
              <g id={`${market}-ground`}>
                <path className="shape-grid" d={grid} />
                <path className="shape-volume" d={volume} />
              </g>
              <g id={`${market}-candles`}>
                <path className="shape-wicks" d={wicks} />
                <path className="shape-rising" d={rising} />
                <path className="shape-falling" d={falling} />
              </g>
            </g>
          );
        })}
      </defs>
    </svg>
  );
}

type Props = { market: Market; lead: number };

/** The example's 24 days after `lead` days of run-up, stretched to fill its box. */
export function Candles({ market, lead }: Props) {
  return (
    <svg
      className="candles" viewBox={`${(LEAD_DAYS - lead) * DAY_WIDTH} 0 ${(lead + DAYS) * DAY_WIDTH} 1000`}
      preserveAspectRatio="none" aria-hidden="true" focusable="false"
    >
      <use href={`#${market}-ground`} />
      <use href={`#${market}-candles`} />
    </svg>
  );
}

/** Days at the left of the chart before the example starts, by width of screen */
export const WIDTHS = ["narrow", "wide"] as const;
export const dayLeft = (lead: number, day: number) => ((lead + day) / (lead + DAYS)) * 100;
export const percent = (value: number) => `${+value.toFixed(3)}%`;

/** Prices on the right. One that would sit under a level's own label hides. */
export function Ticks({ axis, near = [] }: { axis: Example["axis"]; near?: number[] }): ReactNode {
  const gap = (axis.max - axis.min) * 0.055;
  return gridPrices(axis).map((price) => {
    const top = priceTop(axis, price);
    return top < 5 || top > 95 ? null : (
      <span
        key={price} className="tick" style={{ top: percent(top) }} aria-hidden="true"
        data-near={near.some((other) => Math.abs(other - price) < gap) ? "" : undefined}
      >
        {price}
      </span>
    );
  });
}
