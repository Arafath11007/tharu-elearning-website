"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Company, Market } from "@/lib/companies";

const HOST = "https://www.tradingview-widget.com";

/*
 * How long to wait before the practice chart takes over. Measured from the frame's start: on a fast line it answers after
 * 1 s and has prices after 2 s, on slow 4G after 8 s and 14 s. So the wait for prices grows with the wait for the answer.
 */
const ANSWER_MS = 15_000;
const PRICES_MS = 8_000;
const LONGEST_MS = 30_000;

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();

/** "#2a0f18" → "rgba(42, 15, 24, 0.08)", the form TradingView's documentation uses */
function faint(hex: string, alpha: number): string {
  const full = hex.length === 4 ? hex.replace(/[^#]/g, "$&$&") : hex;
  return `rgba(${[1, 3, 5].map((at) => parseInt(full.slice(at, at + 2), 16)).join(", ")}, ${alpha})`;
}

function address(market: Market, { symbol }: Company): string {
  const night = market === "us";
  const settings = {
    symbol, interval: "D", style: "1", locale: "en", autosize: true,
    theme: night ? "dark" : "light",
    timezone: night ? "America/New_York" : "Asia/Kolkata",
    backgroundColor: token(night ? "ink-deep" : "white"),
    gridColor: night ? faint(token("white"), 0.07) : faint(token("ink"), 0.08),
    hide_top_toolbar: true, hide_side_toolbar: true, allow_symbol_change: false, save_image: false, calendar: false,
  };
  return `${HOST}/embed-widget/advanced-chart/?locale=en#${encodeURIComponent(JSON.stringify(settings))}`;
}

type Props = { market: Market; company: Company; moving: boolean; onReady: () => void; onFail: () => void };

/**
 * TradingView's Advanced Chart, which is the frame its own embed script would add. Give it a new `key` for a new company.
 * The frame reports that it has drawn in messages that TradingView does not document (`quoteUpdate`, `tv-widget-load`).
 * If they change, visitors get the practice chart. e2e/tests/market-chart.spec.ts watches the real ones.
 */
export function MarketChart({ market, company, moving, onReady, onFail }: Props) {
  const [src] = useState(() => address(market, company));
  const frame = useRef<HTMLIFrameElement>(null);
  const drew = useEffectEvent(onReady);
  const fail = useEffectEvent(onFail);

  useEffect(() => {
    const start = performance.now();
    let answered = false;
    let timer = setTimeout(() => fail(), navigator.onLine ? ANSWER_MS : 0);
    const next = (then: () => void, ms: number) => {
      clearTimeout(timer);
      timer = setTimeout(then, ms);
    };
    const onMessage = ({ source, data }: MessageEvent) => {
      if (source !== frame.current?.contentWindow) return;
      const text = typeof data === "string" ? data : JSON.stringify(data);
      // The first price comes with the candles. A frame that loads but gets no prices stays empty, so that is a failure.
      if (text.includes("quoteUpdate")) {
        removeEventListener("message", onMessage);
        next(() => drew(), 150);
      } else if (text.includes("tv-widget-load") && !answered) {
        answered = true;
        const waited = performance.now() - start;
        next(() => fail(), Math.min(Math.max(PRICES_MS, waited * 1.5), LONGEST_MS - waited));
      }
    };
    addEventListener("message", onMessage);
    return () => {
      removeEventListener("message", onMessage);
      clearTimeout(timer);
    };
  }, []);

  return <iframe ref={frame} src={src} title={`${company.name}, daily price chart by TradingView`} inert={!moving} />;
}
