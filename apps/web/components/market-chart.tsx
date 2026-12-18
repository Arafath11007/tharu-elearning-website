import type { components } from "@/lib/api/schema";
import type { Company, Market } from "@/lib/companies";

/** `market_chart_source` from the profile: what the chart on Home shows. */
export type ChartSource = components["schemas"]["ProfileOut"]["market_chart_source"];
export type MarketBars = components["schemas"]["MarketBars"];

/**
 * What our own chart's prices are, for its caption. TradingView says nothing. Sample prices name no exchange or provider;
 * real ones carry the provider and the licence's credit line exactly as typed in the admin.
 */
export type Drawn =
  | { kind: "sample" }
  | { kind: "real"; lastDate: string; provider: string; attribution: string; adjusted: boolean };

/** `null` when there is nothing to draw. */
export function drawnFrom(prices: MarketBars): Drawn | null {
  if (!prices.bars.length || !prices.last_date) return null;
  if (prices.kind === "sample") return { kind: "sample" };
  return {
    kind: "real", lastDate: prices.last_date, provider: prices.provider_name ?? "", attribution: prices.attribution ?? "",
    adjusted: prices.adjustment === "splits",
  };
}

/**
 * What every chart provider gets: components/tradingview-chart.tsx and components/own-chart.tsx. market-desk.tsx picks one.
 * Give it a new `key` for a new company or a new attempt.
 * `onEmpty` means the source answered but has no prices for this company.
 */
export type ChartProps = {
  market: Market; company: Company; moving: boolean;
  onReady: (drawn?: Drawn) => void; onFail: () => void; onEmpty: () => void;
};
