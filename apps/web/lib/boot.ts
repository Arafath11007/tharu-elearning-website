import type { Market } from "./companies";

declare global {
  interface Window {
    /** The market Home opens on: from the link, or from the time in India. */
    openingMarket?: () => Market;
  }
}

export const DISMISSED = "edufex:dismissed-announcement";

const inScript = (value: string) => JSON.stringify(value).replaceAll("<", "\\u003c");

/**
 * Runs in <head> before anything is painted, so the page never changes its mind in front of the visitor.
 * It only sets attributes on <html>. Anything else that must be settled before the first paint belongs here.
 */
export const bootScript = (announcement = "") => `(() => {
  const root = document.documentElement;
  window.openingMarket = () => {
    const asked = new URLSearchParams(location.search).get("market");
    if (asked === "india" || asked === "us") return asked;
    const hour = +new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hourCycle: "h23" }).format();
    return hour >= 19 || hour < 6 ? "us" : "india";
  };
  if (location.pathname === "/") root.dataset.market = openingMarket();
  try {
    if (localStorage.getItem("${DISMISSED}") === ${inScript(announcement)}) root.dataset.announcement = "dismissed";
  } catch {}
})()`;
