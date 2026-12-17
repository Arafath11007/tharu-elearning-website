import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LOADER_END } from "@/lib/boot";
import { MarketDesk } from "@/components/market-desk";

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

const open = (enabled = true) => {
  const result = render(<MarketDesk enabled={enabled} practice={<p>practice chart</p>} />);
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
  open(false);
  fireEvent.click(screen.getByRole("radio", { name: "US" }));
  act(() => vi.advanceTimersByTime(60_000));
  expect(frame()).toBeNull();
  expect(screen.queryByRole("link", { name: "TradingView" })).toBeNull();
  expect(plot()).toHaveAttribute("data-state", "practice");
  expect(document.documentElement).toHaveAttribute("data-market", "us");
  expect(screen.getByText(/company and prices are invented/)).toBeVisible();
});

it("loads the first company after the page is ready, and shows the chart once it has drawn", () => {
  render(<MarketDesk enabled practice={null} />);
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
  const { unmount } = open(false);
  unmount();
  expect(document.documentElement).not.toHaveAttribute("data-market");
});
