"use client";

/*
 * Drawn with TradingView Lightweight Charts™, Apache License 2.0.
 * Copyright (c) 2025 TradingView, Inc. https://www.tradingview.com/
 * The licence asks for this notice and a link to tradingview.com on the page: the chart's note has the link.
 */
import { useEffect, useEffectEvent, useRef } from "react";
import type { IChartApi } from "lightweight-charts";
import { longDate } from "@/lib/format";
import type { Market } from "@/lib/companies";
import { type ChartProps, type MarketBars, drawnFrom } from "./market-chart";

/** The same wait as TradingView's first answer. */
const WAIT_MS = 15_000;

/** Candles in view at first: the practice chart's counts. The rest is a drag away once the visitor moves the chart. */
const shown = (width: number) => (width >= 1024 ? 68 : 36);

const CURRENCY: Record<Market, string> = { india: "rupees", us: "dollars" };

const barsAddress = ({ market, company }: Pick<ChartProps, "market" | "company">) =>
  `${process.env.NEXT_PUBLIC_API_URL}/api/v1/market/bars?${new URLSearchParams({ market, symbol: company.symbol })}`;

/** Our own chart, from the prices on our server. The library is fetched only when this chart is used. */
export function OwnChart({ market, company, moving, onReady, onFail, onEmpty }: ChartProps) {
  const box = useRef<HTMLDivElement>(null);
  const chart = useRef<IChartApi | null>(null);
  const drew = useEffectEvent(onReady);
  const fail = useEffectEvent(onFail);
  const empty = useEffectEvent(onEmpty);
  const shownNow = useEffectEvent(() => ({ market, company }));

  useEffect(() => {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), WAIT_MS);
    let gone = false;
    const { market, company } = shownNow();
    (async () => {
      const [response, library] = await Promise.all([fetch(barsAddress({ market, company }), { signal: stop.signal }), import("lightweight-charts")]);
      if (!response.ok) throw new Error(`The prices answered ${response.status}`);
      const prices: MarketBars = await response.json();
      clearTimeout(timer);
      if (gone || !box.current) return;
      const about = drawnFrom(prices);
      if (!about || !prices.last_date) return empty();

      // The ground and the ink of the market shown, from the token file through the page's own names.
      const style = getComputedStyle(box.current);
      const name = (property: string) => style.getPropertyValue(property).trim();
      const [ground, ink, quiet, rule] = ["--ground", "--on", "--on-2", "--rule"].map(name);
      const locale = market === "india" ? "en-IN" : "en-US";
      const decimals = (digits: number) => new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
      const made = library.createChart(box.current, {
        autoSize: true,
        layout: {
          background: { type: library.ColorType.Solid, color: ground }, textColor: quiet,
          fontFamily: style.fontFamily, fontSize: 13, attributionLogo: false,
        },
        grid: { vertLines: { visible: false }, horzLines: { color: rule } },
        leftPriceScale: { visible: false },
        rightPriceScale: { borderColor: rule },
        timeScale: { borderColor: rule, rightOffset: 2 },
        crosshair: { vertLine: { color: quiet, labelBackgroundColor: ink }, horzLine: { color: quiet, labelBackgroundColor: ink } },
        handleScroll: false, handleScale: false,
        localization: {
          locale,
          // Two decimals where a price is read, in the crosshair; whole numbers on the axis unless the range is narrow.
          priceFormatter: (price: number) => decimals(2).format(price),
          tickmarksPriceFormatter: (prices: number[]) => {
            const whole = Math.max(...prices) - Math.min(...prices) > 20;
            return prices.map((price) => decimals(whole ? 0 : 2).format(price));
          },
        },
      });
      // Hollow when the close is up, filled when it is down. Never red and green.
      const candles = made.addSeries(library.CandlestickSeries, {
        upColor: ground, downColor: ink, borderUpColor: ink, borderDownColor: ink, wickUpColor: ink, wickDownColor: ink,
        priceLineVisible: false, lastValueVisible: false,
      });
      candles.setData(prices.bars.map(({ date, open, high, low, close }) => ({ time: date, open, high, low, close })));
      const count = prices.bars.length;
      made.timeScale().setVisibleLogicalRange({ from: count - shown(box.current.clientWidth), to: count + 1 });
      chart.current = made;
      box.current.setAttribute("aria-label", about.kind === "sample"
        ? `${company.name}, sample prices, not real`
        : `${company.name}, daily prices in ${CURRENCY[market]} to ${longDate(prices.last_date, true)}`);
      drew(about);
    })().catch(() => {
      if (!gone) fail();
    });
    return () => {
      gone = true;
      stop.abort();
      clearTimeout(timer);
      chart.current?.remove();
      chart.current = null;
    };
  }, []);

  // Until the visitor asks to move it, the page scrolls over the chart.
  useEffect(() => {
    chart.current?.applyOptions({ handleScroll: moving, handleScale: moving });
  }, [moving]);

  return <div ref={box} className="own-chart" role="img" aria-label={`${company.name}, daily price chart`} />;
}
