import { expect, test } from "@playwright/test";

const PAGES = [
  "/", "/about", "/courses", "/courses/market-foundations", "/courses/reading-price-action", "/courses/risk-and-position-sizing",
  "/courses/us-stocks-from-india", "/contact", "/disclaimer", "/privacy", "/terms", "/refunds", "/no-such-page",
];

for (const width of [320, 360, 375, 768, 1280, 1440]) {
  test(`doubled text fits a ${width} px wide window`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await page.goto(path);
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe("32px");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
      await expect(page.getByRole("banner").getByRole("link", { name: /^Ask/ })).toBeInViewport({ ratio: 1 });
    }
  });
}
