import type { components } from "@/lib/api/schema";
import type { Company, Market } from "@/lib/companies";

/** `market_chart_source` from the profile: what the chart on Home shows. */
export type ChartSource = components["schemas"]["ProfileOut"]["market_chart_source"];
export type MarketBars = components["schemas"]["MarketBars"];

/** What a chart says once it has drawn. TradingView says nothing; our own chart names its prices. */
export type Drawn = { source: string; lastDate: string; adjusted: boolean };

/**
 * What every chart provider gets: components/tradingview-chart.tsx and components/own-chart.tsx. market-desk.tsx picks one.
 * Give it a new `key` for a new company or a new attempt.
 * `onEmpty` means the source answered but has no prices for this company.
 */
export type ChartProps = {
  market: Market; company: Company; moving: boolean;
  onReady: (drawn?: Drawn) => void; onFail: () => void; onEmpty: () => void;
};
