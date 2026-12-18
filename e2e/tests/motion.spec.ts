import { type Page, expect, test } from "@playwright/test";

const html = (page: Page) => page.locator("html");
/** Whether the loader played. It is gone again after about a second, so this watches from before the first paint. */
async function watch(page: Page) {
  await page.addInitScript(() => {
    new MutationObserver((_, observer) => {
      if (!document.documentElement.hasAttribute("data-loader")) return;
      (window as unknown as { played: boolean }).played = true;
      observer.disconnect();
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ["data-loader"] });
  });
  return () => page.evaluate(() => "played" in window);
}

test("the loader plays on the first page only, and leaves the page usable", async ({ page }) => {
  const played = await watch(page);
  await page.goto("/about");
  expect(await played()).toBe(true);
  await expect(html(page)).not.toHaveAttribute("data-loader");
  await expect(page.locator(".loader")).toBeHidden();
  await page.goto("/courses");
  expect(await played()).toBe(false);
});

test("a key skips the loader", async ({ page }) => {
  await page.goto("/contact", { waitUntil: "commit" });
  await page.locator(".loader").waitFor({ state: "attached" });
  await page.keyboard.press("Tab");
  await expect(html(page)).not.toHaveAttribute("data-loader", { timeout: 1000 });
});

test("reduced motion shows no loader and finished drawings", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "commit" });
  await page.locator(".loader").waitFor({ state: "attached" });
  await expect(page.locator(".loader")).toBeHidden();
  await expect(page.locator("#courses")).toBeAttached();
  await expect(html(page)).not.toHaveAttribute("data-motion");
});

test("drawings finish when they come into view", async ({ page }) => {
  await page.goto("/");
  const bars = page.locator(".course-choices");
  await expect(html(page)).toHaveAttribute("data-motion");
  await expect(bars).not.toHaveAttribute("data-seen");
  await bars.scrollIntoViewIfNeeded();
  await expect(bars).toHaveAttribute("data-seen");
});

test("no page moves while it loads, with the loader", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium measures layout shift.");
  for (const path of ["/", "/about", "/courses", "/courses?market=us", "/contact", "/no-such-page"]) {
    await page.goto(path);
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await page.waitForTimeout(1500);
    const shift = await page.evaluate(() => new Promise<number>((resolve) => {
      let sum = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & { value: number })[]) sum += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
      setTimeout(() => resolve(sum), 200);
    }));
    expect(shift, path).toBeLessThan(0.02);
  }
});

test("the headline keeps each market on one line from 1024 px", async ({ page }) => {
  for (const [width, height] of [[1024, 768], [1280, 800], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const lines = await page.locator(".sky h1").evaluate((h1) => h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight));
    expect(Math.round(lines), `${width} px`).toBe(2);
  }
});
