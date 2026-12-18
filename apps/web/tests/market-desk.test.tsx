import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const drawing = vi.hoisted(() => ({ series: [] as unknown[], options: [] as unknown[] }));
vi.mock("lightweight-charts", () => ({
  ColorType: { Solid: "solid" },
  CandlestickSeries: "candles",
  createChart: (_box: HTMLElement, options: unknown) => {
    drawing.options.push(options);
    return {
      addSeries: (_kind: string, style: unknown) => {
        drawing.series.push(style);
        return { setData: () => {} };
      },
      timeScale: () => ({ setVisibleLogicalRange: () => {} }),
      applyOptions: (next: unknown) => drawing.options.push(next),
      remove: () => {},
    };
  },
}));
import { LOADER_END } from "@/lib/boot";
import type { ChartSource } from "@/components/market-chart";
import { MarketDesk, chart } from "@/components/market-desk";
import { OwnChart } from "@/components/own-chart";
import { TradingViewChart } from "@/components/tradingview-chart";
import { COMPANIES } from "./fixtures-companies";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "performance"] });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new Event("close")); };
  Element.prototype.scrollIntoView = () => {};
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete document.documentElement.dataset.market;
  delete document.documentElement.dataset.loader;
});

const open = (source: ChartSource = "tradingview") => {
  const result = render(<MarketDesk source={source} companies={COMPANIES} practice={<p>practice chart</p>} />);
  act(() => vi.advanceTimersByTime(300));
  return result;
};
const frame = () => document.querySelector("iframe");
const plot = () => document.querySelector(".plot");
const says = (message: string, from: Window | null = frame()!.contentWindow) =>
  act(() => {
    window.dispatchEvent(new MessageEvent("message", { data: { name: message }, source: from }));
    vi.advanceTimersByTime(200);
  });
const settings = () => JSON.parse(decodeURIComponent(new URL(frame()!.src).hash.slice(1)));

it("asks TradingView for nothing while the switch is off, and still changes market", () => {
  open("off");
  fireEvent.click(screen.getByRole("radio", { name: "US" }));
  act(() => vi.advanceTimersByTime(60_000));
  expect(frame()).toBeNull();
  expect(screen.queryByRole("link", { name: "TradingView" })).toBeNull();
  expect(plot()).toHaveAttribute("data-state", "practice");
  expect(document.documentElement).toHaveAttribute("data-market", "us");
  expect(screen.getByText(/company and prices are invented/)).toBeVisible();
});

it("loads the first company after the page is ready, and shows the chart once it has drawn", () => {
  render(<MarketDesk source="tradingview" companies={COMPANIES} practice={null} />);
  expect(frame()).toBeNull();
  act(() => vi.advanceTimersByTime(300));
  expect(new URL(frame()!.src).origin).toBe("https://www.tradingview-widget.com");
  expect(settings()).toMatchObject({ symbol: "BSE:ASIANPAINT", theme: "light", timezone: "Asia/Kolkata" });
  expect(screen.getByRole("link", { name: "TradingView" })).toBeVisible();
  expect(screen.getByRole("button", { name: /^Move/ })).toBeDisabled();
  says("quoteUpdate", window);
  expect(plot()).toHaveAttribute("data-state", "loading");
  says("quoteUpdate");
  expect(plot()).toHaveAttribute("data-state", "ready");
  expect(frame()).toHaveAttribute("inert");
  fireEvent.click(screen.getByRole("button", { name: /^Move/ }));
  expect(frame()).not.toHaveAttribute("inert");
  expect(screen.getByRole("button", { name: "Done" })).toBeVisible();
});

it("falls back to the practice chart after 15 seconds and can try again", () => {
  open();
  act(() => vi.advanceTimersByTime(15_000));
  expect(frame()).toBeNull();
  expect(plot()).toHaveAttribute("data-state", "practice");
  expect(screen.getByText(/^The market chart did not load\. This is a practice chart: the/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Try the market chart again" }));
  act(() => vi.advanceTimersByTime(20));
  expect(frame()).not.toBeNull();
  expect(screen.getByRole("button", { name: /^Company shown/ })).toHaveFocus();
});

it("gives up on a chart that loads but gets no prices", () => {
  open();
  says("tv-widget-load");
  act(() => vi.advanceTimersByTime(7000));
  says("tv-widget-load");
  expect(plot()).toHaveAttribute("data-state", "loading");
  act(() => vi.advanceTimersByTime(1000));
  expect(plot()).toHaveAttribute("data-state", "practice");
  expect(screen.getByRole("button", { name: "Try the market chart again" })).toBeVisible();
});

it("waits longer for prices when the chart itself was slow to load", () => {
  open();
  act(() => vi.advanceTimersByTime(12_000));
  says("tv-widget-load");
  act(() => vi.advanceTimersByTime(15_000));
  expect(plot()).toHaveAttribute("data-state", "loading");
  says("quoteUpdate");
  act(() => vi.advanceTimersByTime(60_000));
  expect(plot()).toHaveAttribute("data-state", "ready");
});

it("asks TradingView for nothing until the loader has gone", () => {
  document.documentElement.dataset.loader = "";
  open();
  act(() => vi.advanceTimersByTime(5000));
  expect(frame()).toBeNull();
  delete document.documentElement.dataset.loader;
  act(() => {
    window.dispatchEvent(new Event(LOADER_END));
    vi.advanceTimersByTime(300);
  });
  expect(frame()).not.toBeNull();
});

it("does not wait when the visitor is offline", () => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  open();
  act(() => vi.advanceTimersByTime(0));
  expect(plot()).toHaveAttribute("data-state", "practice");
});

it("chooses a company with the keyboard and follows it to its market", () => {
  open();
  fireEvent.click(screen.getByRole("button", { name: /^Company shown/ }));
  const search = screen.getByRole("combobox", { name: "Search this list" });
  fireEvent.change(search, { target: { value: "micros" } });
  expect(screen.getAllByRole("option")).toHaveLength(1);
  expect(search).toHaveAttribute("aria-activedescendant", screen.getByRole("option").id);
  fireEvent.keyDown(search, { key: "Enter" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(settings()).toMatchObject({ symbol: "NASDAQ:MSFT", theme: "dark", timezone: "America/New_York" });
  expect(screen.getByText("Showing Microsoft. Delayed about 15 minutes.")).toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "US" })).toBeChecked();
});

it("says when nothing matches", () => {
  open();
  fireEvent.click(screen.getByRole("button", { name: /^Company shown/ }));
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "zzz" } });
  fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowDown" });
  expect(screen.getByText(/^No match among these 44 companies/)).toBeVisible();
});

it("gives the header back its day colours when the visitor leaves Home", () => {
  const { unmount } = open("off");
  unmount();
  expect(document.documentElement).not.toHaveAttribute("data-market");
});

it("picks the chart provider from the admin's source", () => {
  const props = { key: "k", market: "india" as const, company: { symbol: "BSE:ITC", name: "ITC", exchange: "BSE" }, moving: false, onReady() {}, onFail() {}, onEmpty() {} };
  expect(chart("off", props)).toBeNull();
  expect((chart("tradingview", props) as { type: unknown }).type).toBe(TradingViewChart);
  expect((chart("own", props) as { type: unknown }).type).toBe(OwnChart);
});

const BARS = {
  market: "india", symbol: "BSE:ASIANPAINT", currency: "INR", kind: "real", source: "BSE bhavcopy",
  provider_name: "Example Data Ltd", attribution: "Prices: Example Data Ltd.", last_date: "2026-11-13",
  adjustment: "splits",
  bars: [{ date: "2026-11-13", open: 10, high: 12, low: 9, close: 11, volume: 5 }],
};
const answer = (body: unknown, status = 200) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));
const settle = () => act(async () => {
  for (let turn = 0; turn < 10; turn++) await Promise.resolve();
  await vi.dynamicImportSettled();
});

it("draws our own chart from real prices, with its date, provider, credit line and licence link, and never a TradingView frame", async () => {
  drawing.series.length = 0;
  document.documentElement.style.setProperty("--ground", "#ffffff");
  document.documentElement.style.setProperty("--on", "#2a0f18");
  answer(BARS);
  open("own");
  expect(screen.getByText("Loading the Asian Paints chart")).toBeInTheDocument();
  expect(document.querySelector(".chart-note.invisible")).toHaveAttribute("aria-hidden", "true");
  await settle();
  expect(vi.mocked(fetch).mock.calls[0][0]).toBe(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/market/bars?market=india&symbol=BSE%3AASIANPAINT`);
  expect(plot()).toHaveAttribute("data-state", "ready");
  expect(frame()).toBeNull();
  expect(document.querySelector(".chart-note .max-md\\:hidden")).toHaveTextContent(
    "Daily prices to 13 Nov 2026, at least 35 days old, adjusted for splits. An example, not a recommendation. Prices: Example Data Ltd. Chart software: TradingView Lightweight Charts.",
  );
  expect(screen.getByText(/^Daily prices to 13 Nov 2026, 35\+ days old, split-adjusted\. Not a recommendation\. Prices: Example Data Ltd\. Chart software:/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "TradingView Lightweight Charts" })).toHaveAttribute("href", "https://www.tradingview.com/");
  expect(screen.getByRole("img", { name: "Asian Paints, daily prices in rupees to 13 November 2026" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "What TradingView receives" })).toBeNull();
  // Hollow up, filled down, one ink: no colour of its own.
  const [style] = drawing.series as Record<string, string>[];
  expect(style.borderUpColor).toBe(style.borderDownColor);
  expect(style.downColor).toBe(style.borderUpColor);
  expect(style.upColor).not.toBe(style.downColor);
  fireEvent.click(screen.getByRole("button", { name: /^Move/ }));
  expect(drawing.options.at(-1)).toEqual({ handleScroll: true, handleScale: true });
});

it("says plainly when a company has no prices yet, and keeps the company button", async () => {
  answer({ ...BARS, source: null, last_date: null, bars: [] });
  open("own");
  await settle();
  expect(plot()).toHaveAttribute("data-state", "practice");
  const text = "No prices loaded yet for Asian Paints. Choose another company. Below is a practice chart with an invented company and prices. An example, not a recommendation.";
  expect(screen.getByText(text, { selector: ".chart-note" })).toBeVisible();
  expect(screen.getByText(text, { selector: "[role=status]" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^Company shown/ })).toBeVisible();
  expect(screen.queryByRole("button", { name: /^Move/ })).toBeNull();
});

it("falls back to the practice chart when our prices do not arrive", async () => {
  answer({ code: "server_error" }, 500);
  open("own");
  await settle();
  expect(plot()).toHaveAttribute("data-state", "practice");
  expect(screen.getByRole("button", { name: "Try the market chart again" })).toBeVisible();
});

it("leaves out the split adjustment when the prices are raw", async () => {
  answer({ ...BARS, adjustment: "raw" });
  open("own");
  await settle();
  expect(screen.getByText(/^Daily prices to 13 Nov 2026, at least 35 days old\. An example/)).toBeInTheDocument();
  expect(screen.getByText(/^Daily prices to 13 Nov 2026, 35\+ days old\. Not a/)).toBeInTheDocument();
});

const SAMPLE = { ...BARS, kind: "sample", source: "Sample data", provider_name: null, attribution: null };

it("labels sample prices as invented, without a date, exchange or provider", async () => {
  answer(SAMPLE);
  open("own");
  await settle();
  expect(plot()).toHaveAttribute("data-state", "ready");
  const note = document.querySelector(".chart-note.needs-js")!;
  expect(note.querySelector(".max-md\\:hidden")).toHaveTextContent(
    "Invented company and prices. An example for learning to read a chart, not a recommendation. Chart software: TradingView Lightweight Charts.",
  );
  expect(note.querySelector(".md\\:hidden")).toHaveTextContent("Invented company and prices. Not a recommendation. Chart software: TradingView.");
  expect(note.textContent).not.toMatch(/BSE|Sample data|2026|Source/);
  expect(screen.getByRole("img", { name: "Asian Paints, invented prices" })).toBeInTheDocument();
});

it("holds the caption's space with the opening company's own note, unseen, until the prices arrive", async () => {
  answer(SAMPLE);
  render(<MarketDesk source="own" companies={COMPANIES} opening={{ india: { kind: "sample" }, us: null }} practice={null} />);
  const note = document.querySelector(".chart-note.needs-js")!;
  expect(note).toHaveClass("invisible");
  expect(note).toHaveAttribute("aria-hidden", "true");
  expect(note).toHaveTextContent(/^Invented company and prices\./);
  act(() => vi.advanceTimersByTime(300));
  await settle();
  expect(note).not.toHaveClass("invisible");
});

it("goes to the practice chart for a company hidden after the page was built", async () => {
  answer({ code: "not_found" }, 404);
  open("own");
  await settle();
  expect(plot()).toHaveAttribute("data-state", "practice");
});

it("shows only the practice chart when the company list is empty", () => {
  vi.stubGlobal("fetch", vi.fn());
  render(<MarketDesk source="own" companies={{ india: [], us: [] }} practice={<p>practice chart</p>} />);
  act(() => vi.advanceTimersByTime(60_000));
  expect(plot()).toHaveAttribute("data-state", "practice");
  expect(fetch).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: /^Company shown/ })).toBeNull();
});

const SAMPLE_COMPANIES = {
  india: [{ symbol: "SAMPLE:A", name: "Sample company A", exchange: "Sample", kind: "sample" as const }],
  us: [{ symbol: "NASDAQ:AAPL", name: "Apple", exchange: "Nasdaq", kind: "real" as const }],
};

it("chooses the caption per market: invented in one, real in the other", async () => {
  vi.stubGlobal("fetch", vi.fn(async (address: string) => new Response(JSON.stringify(
    address.includes("SAMPLE") ? { ...SAMPLE, symbol: "SAMPLE:A" } : { ...BARS, market: "us", symbol: "NASDAQ:AAPL", currency: "USD" },
  ))));
  render(<MarketDesk source="own" companies={SAMPLE_COMPANIES} practice={null} />);
  act(() => vi.advanceTimersByTime(300));
  await settle();
  expect(screen.getByRole("img", { name: "Sample company A, invented prices" })).toBeInTheDocument();
  expect(document.querySelector(".chart-note.needs-js")).toHaveTextContent(/^Invented company and prices\./);
  fireEvent.click(screen.getByRole("radio", { name: "US" }));
  act(() => vi.advanceTimersByTime(20));
  await settle();
  expect(screen.getByRole("img", { name: "Apple, daily prices in dollars to 13 November 2026" })).toBeInTheDocument();
  expect(document.querySelector(".chart-note.needs-js")).toHaveTextContent(/not a recommendation\. Prices: Example Data Ltd\. Chart/);
  fireEvent.click(screen.getByRole("button", { name: /^Company shown/ }));
  expect(screen.getByText(/^Large, well-known companies, and invented ones with invented prices\./)).toBeInTheDocument();
  expect(screen.getByText("Invented prices")).toBeInTheDocument();
});

it("shows the credit line as received, adding only a missing full stop, and never says Source twice", async () => {
  answer({ ...BARS, attribution: "Source: BSE Ltd" });
  open("own");
  await settle();
  const note = document.querySelector(".chart-note.needs-js")!;
  expect(note.querySelector(".max-md\\:hidden")).toHaveTextContent(/not a recommendation\. Source: BSE Ltd\. Chart software:/);
  expect(note.textContent!.match(/Source/g)).toHaveLength(2);
  expect(note.textContent).not.toContain("bhavcopy");
});
