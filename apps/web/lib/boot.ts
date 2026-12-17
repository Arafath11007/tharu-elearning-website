import type { Market } from "./companies";

declare global {
  interface Window {
    /** The market Home opens on: from the link, or from the time in India. */
    openingMarket?: () => Market;
  }
}

/** The pages that open on a coloured head, which the loader settles into */
const LOADER_PAGES = /^\/(about|contact|courses(\/[^/]+)?)?$/;
export const SEEN = "edufex:seen";
/** Sent to the window when the loader has gone, or at once when there is none */
export const LOADER_END = "edufex:loader-end";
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
  if (location.pathname === "/courses" && location.search) root.dataset.filtered = "";
  try {
    if (localStorage.getItem("${DISMISSED}") === ${inScript(announcement)}) root.dataset.announcement = "dismissed";
  } catch {}
  // If a script of the site cannot load, or none has started after a while, show what works without them.
  const noScripts = () => root.dataset.scripts ??= "failed";
  addEventListener("error", ({ target }) => target instanceof HTMLScriptElement && target.src.startsWith(location.origin) && noScripts(), true);
  setTimeout(noScripts, 15000);
  let seen = false;
  try {
    seen = !!sessionStorage.getItem("${SEEN}");
    sessionStorage.setItem("${SEEN}", "1");
  } catch {}
  if (!seen && !location.hash && ${LOADER_PAGES}.test(location.pathname)) root.dataset.loader = "";
})()`;

/**
 * Runs once the page's head is in the document. The loader ends by itself in CSS. This tells it where the coloured
 * head ends, lets any input skip it, and tidies up.
 */
export const LOADER_SCRIPT = `(() => {
  const root = document.documentElement;
  const loader = document.querySelector(".loader");
  const head = document.querySelector("[data-head]");
  if (!("loader" in root.dataset) || !head) return void delete root.dataset.loader;
  const measure = () => loader.style.setProperty("--k", Math.min(1, head.getBoundingClientRect().bottom / innerHeight).toFixed(4));
  measure();
  document.fonts.ready.then(measure);
  const inputs = ["wheel", "touchstart", "pointerdown", "keydown"];
  const end = () => {
    if (!("loader" in root.dataset)) return;
    delete root.dataset.loader;
    dispatchEvent(new Event("${LOADER_END}"));
    for (const input of inputs) removeEventListener(input, skip);
  };
  const skip = () => {
    loader.dataset.skip = "";
    setTimeout(end, 140);
  };
  for (const input of inputs) addEventListener(input, skip, { passive: true, once: true });
  setTimeout(end, 1300);
})()`;
