import { afterEach, expect, it, vi } from "vitest";
import { DISMISSED, bootScript } from "@/lib/boot";

const root = document.documentElement;
const boot = (path: string, announcement?: string) => {
  history.replaceState(null, "", path);
  // The same text the page puts in its <script>.
  new Function(bootScript(announcement))();
};

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
  sessionStorage.clear();
  delete root.dataset.scripts;
  delete root.dataset.loader;
  delete root.dataset.market;
  delete root.dataset.announcement;
});

it.each([["18:59", "india"], ["19:00", "us"], ["23:30", "us"], ["05:59", "us"], ["06:00", "india"]])("opens Home at %s in India on %s", (time, market) => {
  vi.useFakeTimers({ now: Date.parse(`2026-12-16T${time}+05:30`) });
  boot("/");
  expect(root.dataset.market).toBe(market);
});

it("lets the link choose, and leaves other pages alone", () => {
  boot("/?market=us");
  expect(root.dataset.market).toBe("us");
  delete root.dataset.market;
  boot("/courses?market=us");
  expect(root.dataset.market).toBeUndefined();
});

it("hides the announcement that was dismissed, and shows a new one", () => {
  localStorage.setItem(DISMISSED, "Old </script> news");
  boot("/", "New news");
  expect(root.dataset.announcement).toBeUndefined();
  boot("/", "Old </script> news");
  expect(root.dataset.announcement).toBe("dismissed");
});

it("cannot be closed early by text from the admin", () => {
  expect(bootScript('</script><script>alert("x")')).not.toContain("</script");
});

it.each(["/", "/about", "/contact", "/courses", "/courses/some-course"])("plays the loader once, on %s", (path) => {
  boot(path);
  expect(root.dataset.loader).toBe("");
  delete root.dataset.loader;
  boot("/");
  expect(root.dataset.loader).toBeUndefined();
});

it.each(["/privacy", "/no/such/page", "/about#week"])("shows %s without the loader, and counts it as the first page", (path) => {
  boot(path);
  expect(root.dataset.loader).toBeUndefined();
  boot("/");
  expect(root.dataset.loader).toBeUndefined();
});

it("shows what works without scripts when one of the site's own does not arrive", () => {
  boot("/");
  const script = document.head.appendChild(document.createElement("script"));
  script.src = "https://elsewhere.example/a.js";
  script.dispatchEvent(new Event("error"));
  expect(root.dataset.scripts).toBeUndefined();
  script.src = "/_next/static/a.js";
  script.dispatchEvent(new Event("error"));
  expect(root.dataset.scripts).toBe("failed");
  script.remove();
});

it("stops waiting after 15 seconds, unless the site has started", () => {
  vi.useFakeTimers();
  boot("/");
  vi.advanceTimersByTime(14_000);
  expect(root.dataset.scripts).toBeUndefined();
  vi.advanceTimersByTime(1000);
  expect(root.dataset.scripts).toBe("failed");
  root.dataset.scripts = "run";
  boot("/");
  vi.advanceTimersByTime(15_000);
  expect(root.dataset.scripts).toBe("run");
});
