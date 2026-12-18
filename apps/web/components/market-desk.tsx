"use client";

import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { LOADER_END } from "@/lib/boot";
import { type Companies, type Company, type Market, MARKET_COPY } from "@/lib/companies";
import { CompanyPicker } from "./company-picker";
import type { ChartProps, ChartSource, Drawn } from "./market-chart";
import { OwnChart } from "./own-chart";
import { TradingViewChart } from "./tradingview-chart";

const MARKETS: { market: Market; label: string }[] = [{ market: "india", label: "India" }, { market: "us", label: "US" }];

/** Runs once the page has loaded, the loader has gone and the browser is free, so the chart competes with neither. */
function whenIdle(start: () => void): () => void {
  let stop = () => {};
  const wait = () => {
    if ("loader" in document.documentElement.dataset) return addEventListener(LOADER_END, wait, { once: true });
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(start, { timeout: 2000 });
      stop = () => cancelIdleCallback(id);
    } else {
      const id = setTimeout(start, 200);
      stop = () => clearTimeout(id);
    }
  };
  if (document.readyState === "complete") wait();
  else addEventListener("load", wait, { once: true });
  return () => {
    removeEventListener("load", wait);
    removeEventListener(LOADER_END, wait);
    stop();
  };
}

const emptyText = (name: string) =>
  `No prices loaded yet for ${name}. Choose another company. Below is a practice chart with an invented company and prices. An example, not a recommendation.`;

const TRADINGVIEW_LINK = { href: "https://www.tradingview.com/", rel: "noopener nofollow", target: "_blank" } as const;

/** "2026-04-24" → "24 Apr 2026" */
const shortDate = (iso: string) => {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${"Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[month - 1]} ${year}`;
};

/** Our own chart's note: a long one from 48rem, a short one on phones. Lightweight Charts' licence asks for the link. */
/**
 * Until the prices arrive, the note of the opening company (read on the server) holds the space, unseen, so the chart
 * below does not move. Without one, a real note of the usual length does.
 */
const STAND_IN: Drawn = { kind: "real", lastDate: "2026-09-30", provider: "BSE bhavcopy", attribution: "Prices: BSE Ltd., licensed through Example Data Ltd.", adjusted: true };

function OwnNote({ drawn, standIn }: { drawn: Drawn | null; standIn: Drawn | null }) {
  const shown = drawn ?? standIn ?? STAND_IN;
  const hidden = { className: `chart-note needs-js ${drawn ? "" : "invisible"}`, "aria-hidden": drawn ? undefined : true };
  if (shown.kind === "sample") {
    return (
      <p {...hidden}>
        <span className="max-md:hidden">
          Invented company and prices. An example for learning to read a chart, not a recommendation.{" "}
          <span className="inline-block">Chart software: <a {...TRADINGVIEW_LINK}>TradingView Lightweight Charts</a>.</span>
        </span>
        <span className="md:hidden">Invented company and prices. Not a recommendation. Chart software: <a {...TRADINGVIEW_LINK}>TradingView</a>.</span>
      </p>
    );
  }
  const to = ` to ${shortDate(shown.lastDate)}`;
  // The licence's credit line, exactly as received. It names the source itself, so nothing is added but a full stop.
  const credit = shown.attribution.trim();
  const source = credit ? ` ${credit}${credit.endsWith(".") ? "" : "."}` : "";
  return (
    <p {...hidden}>
      <span className="max-md:hidden">
        Daily prices{to}, at least 35 days old{shown.adjusted ? ", adjusted for splits" : ""}. An example, not a recommendation.{source}{" "}
        <span className="inline-block">Chart software: <a {...TRADINGVIEW_LINK}>TradingView Lightweight Charts</a>.</span>
      </span>
      <span className="md:hidden">
        Daily prices{to}, 35+ days old{shown.adjusted ? ", split-adjusted" : ""}. Not a recommendation.{source} Chart software:{" "}
        <a {...TRADINGVIEW_LINK}>TradingView</a>.
      </span>
    </p>
  );
}

/** The chart provider for a source. `off` has none: then nothing is asked from outside. */
export function chart(source: ChartSource, { key, ...props }: ChartProps & { key: string }): ReactNode {
  if (source === "own") return <OwnChart key={key} {...props} />;
  if (source === "tradingview") return <TradingViewChart key={key} {...props} />;
  return null;
}

/**
 * The market switch and the chart under the headline. `source` is the switch in the admin: when it is `off`, nothing here
 * asks anyone for anything, and only `tradingview` asks TradingView. The practice chart is always in the page and is what
 * shows whenever the other cannot.
 *
 * The chart waits in "idle" until something calls `setState("loading")`. A consent button would do that instead of `whenIdle`.
 */
export function MarketDesk({ source: chosenSource, companies, opening, practice }: {
  source: ChartSource; companies: Companies; opening?: Record<Market, Drawn | null>; practice: ReactNode;
}) {
  // Without companies in both markets there is nothing to open, so only the practice chart shows.
  const source = companies.india.length && companies.us.length ? chosenSource : "off";
  const own = source === "own";
  const [market, setMarket] = useState<Market>("india");
  const [chosen, setChosen] = useState<Record<Market, Company>>({ india: companies.india[0], us: companies.us[0] });
  const [state, setState] = useState<"off" | "idle" | "loading" | "ready" | "empty" | "failed">(source === "off" ? "off" : "idle");
  const [drawn, setDrawn] = useState<Drawn | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [moving, setMoving] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const companyButton = useRef<HTMLButtonElement>(null);
  const moveButton = useRef<HTMLButtonElement>(null);

  const company = chosen[market];
  // The company button stays when a company has no prices, so the visitor can choose another.
  const controls = state !== "off" && state !== "failed";
  const practising = !controls || state === "empty";
  const age = (side: Market) => (!own ? MARKET_COPY[side].age : chosen[side]?.kind === "sample" ? "Invented prices" : "Daily prices, at least 35 days old");

  // The boot script has already coloured the page. This is for arriving from another page, and for the controls.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const opening = (root.dataset.market as Market | undefined) ?? window.openingMarket?.() ?? "india";
    root.dataset.market = opening;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMarket(opening);
    return () => {
      delete root.dataset.market;
    };
  }, []);

  useEffect(() => (source === "off" ? undefined : whenIdle(() => setState("loading"))), [source]);

  /*
   * A click in TradingView's chart gives its frame the focus, and the frame keeps Tab to itself (WCAG 2.1.2). So after a
   * click the focus comes back to the "Done" button. The mouse still moves the chart. Tab from the button goes into
   * the frame and out again, and that way is left alone.
   */
  useEffect(() => {
    if (!moving) return;
    let tabbed = 0;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Tab") tabbed = performance.now();
    };
    const onBlur = () => setTimeout(() => {
      if (document.activeElement?.tagName === "IFRAME" && performance.now() - tabbed > 500) moveButton.current?.focus({ preventScroll: true });
    });
    addEventListener("keydown", onKey, true);
    addEventListener("blur", onBlur);
    return () => {
      removeEventListener("keydown", onKey, true);
      removeEventListener("blur", onBlur);
    };
  }, [moving]);

  function show(side: Market) {
    document.documentElement.setAttribute("data-market", side);
    setMarket(side);
    setMoving(false);
    if (state === "off" || state === "idle") return;
    load();
  }

  function load() {
    setAttempt(attempt + 1);
    setDrawn(null);
    setState("loading");
  }

  function choose(side: Market, next: Company) {
    setChosen((now) => ({ ...now, [side]: next }));
    show(side);
    setAnnouncement(`Showing ${next.name}. ${age(side)}.`);
  }

  function fail() {
    setMoving(false);
    setState("failed");
    setAnnouncement("The market chart did not load. This is a practice chart.");
  }

  function ready(about?: Drawn) {
    setDrawn(about ?? null);
    setState("ready");
  }

  function empty() {
    setMoving(false);
    setState("empty");
    setAnnouncement(emptyText(company.name));
  }

  function retry() {
    load();
    // The button that was pressed goes away.
    requestAnimationFrame(() => companyButton.current?.focus());
  }

  return (
    <div className="desk">
      <div className="desk-controls page">
        <fieldset className="switch needs-js" data-follows="">
          <legend className="sr-only">Market</legend>
          {MARKETS.map((option) => (
            <label key={option.market}>
              <input type="radio" name="market" value={option.market} checked={market === option.market} onChange={() => show(option.market)} />
              {option.label}
            </label>
          ))}
        </fieldset>

        {controls ? (
          <>
            <button ref={companyButton} type="button" className="company-button needs-js" aria-haspopup="dialog" onClick={() => setListOpen(true)}>
              <span className="sr-only">Company shown: </span>
              {/* Both are in the page, so the right one shows before JavaScript runs. */}
              {MARKETS.map((side) => <b key={side.market} className={`for-${side.market}`}>{chosen[side.market]?.name}</b>)}
              <span>
                <span className="max-lg:sr-only">Change</span>
                <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 6l5 5 5-5" /></svg>
              </span>
            </button>
            {state === "empty" ? null : <button ref={moveButton} type="button" className="move-button needs-js" data-on={moving ? "" : undefined} disabled={state !== "ready"} onClick={() => setMoving(!moving)}>
              {moving ? "Done" : <>Move<span className="max-md:sr-only">&nbsp;the chart</span></>}
            </button>}
            {own ? (
              state === "empty" ? null : (
                <OwnNote drawn={drawn} standIn={opening?.[market] ?? null} />
              )
            ) : (
              <p className="chart-note needs-js">
                {MARKETS.map((side) => <span key={side.market} className={`for-${side.market}`}>{MARKET_COPY[side.market].age}</span>)}. An example, not a
                recommendation.{" "}
                <span className="md:inline-block">Chart by <a href="https://www.tradingview.com/" rel="noopener nofollow" target="_blank">TradingView</a>.</span>{" "}
                {/* A phone has no room for this one. The company list has it too. */}
                <Link href="/privacy#market-chart" className="inline-block max-md:hidden">What TradingView receives</Link>
              </p>
            )}
          </>
        ) : null}
        <p className={`chart-note ${practising ? "" : "only-without-js"}`}>
          {state === "failed" ? "The market chart did not load. This is a practice chart: the" : null}
          {state === "empty" ? emptyText(company.name) : (
            <>{state === "failed" ? null : "Practice chart. The"} company and prices are invented. An example, not a recommendation.</>
          )}{" "}
          {state === "failed" ? <button type="button" className="text-button standalone" onClick={retry}>Try the market chart again</button> : null}
        </p>
        <p className="sr-only" role="status">{announcement}</p>
      </div>

      <div
        className="plot" data-state={practising ? "practice" : state} data-moving={moving ? "" : undefined}
        onPointerLeave={(event) => event.pointerType === "mouse" && setMoving(false)}
      >
        {state === "loading" || state === "ready" ? chart(source, {
          key: `${company.symbol} ${attempt}`, market, company, moving, onReady: ready, onFail: fail, onEmpty: empty,
        }) : null}
        {practice}
        <div className="plot-loading" aria-hidden="true">
          <svg viewBox="0 0 84 56">
            <path pathLength="1" d="M14 4v10M14 40v12M6 14h16v26H6z" />
            <path pathLength="1" d="M42 10v8M42 34v10M34 18h16v16H34z" />
            <path pathLength="1" d="M70 2v8M70 30v14M62 10h16v20H62z" />
          </svg>
          <p>{MARKETS.map((side) => <span key={side.market} className={`for-${side.market}`}>Loading the {chosen[side.market]?.name} chart{own ? "" : " from TradingView"}</span>)}</p>
        </div>
        {/* Until the visitor asks to move the chart, the page scrolls over it. The button does the same for a keyboard. */}
        {state === "ready" && !moving ? <div className="plot-tap" aria-hidden="true" onClick={() => setMoving(true)} /> : null}
      </div>

      {listOpen ? (
        <CompanyPicker
          market={market} companies={companies} chosen={company} own={own} onChoose={choose}
          onClose={() => {
            setListOpen(false);
            companyButton.current?.focus();
          }}
        />
      ) : null}
    </div>
  );
}
