import { expect, test } from "@playwright/test";

const LABEL = "Illustrative example, not a recommendation";

test("the practice trade works with the keyboard alone", async ({ page }) => {
  await page.goto("/");
  const trade = page.locator(".trade");
  const slider = trade.getByRole("slider", { name: "Your stop-loss" });
  await expect(slider).toHaveValue("402");
  await slider.focus();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowLeft");
  const stop = Number(await slider.inputValue());
  expect(stop).toBeGreaterThan(402);
  await expect(slider).toHaveAttribute("aria-valuetext", `₹${stop}, ₹${412 - stop} below the buying price`);
  await expect(trade.getByRole("definition").first()).toHaveText(String(Math.floor(2000 / (412 - stop))));

  await trade.getByRole("button", { name: "Uncover the next 15 days" }).focus();
  await page.keyboard.press("Enter");
  await expect(slider).toBeDisabled();
  await expect(trade.getByText(`Sold at ₹${stop} on day`).filter({ visible: true })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(slider).toBeEnabled();
});

test("the example switches with the arrow keys and stays labelled", async ({ page }) => {
  await page.goto("/");
  const trade = page.locator(".trade");
  await expect(trade.getByText(LABEL)).toBeVisible();
  await trade.getByRole("radio", { name: "India" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(trade.getByText("Quilmere Tools, an invented company")).toBeVisible();
  await expect(trade.getByText(LABEL)).toBeVisible();
  await expect(page.getByText("Invented prices.", { exact: false }).first()).toBeVisible();
});

test("reduced motion shows every drawing at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const moving = await page.evaluate(() =>
    document.getAnimations().filter((animation) => {
      const { duration, delay } = animation.effect!.getComputedTiming();
      return Number(duration) + (delay ?? 0) > 1;
    }).length);
  expect(moving).toBe(0);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the plan and what happened are there as text, and no dead control shows", async ({ page }) => {
    const asked: string[] = [];
    page.on("request", (request) => asked.push(request.url()));
    await page.goto("/");
    await expect(page.locator(".trade")).toContainText("The plan: buy at ₹412.");
    await expect(page.getByText("Sold at ₹402 on day 15. ₹2,000 lost, as planned.")).toBeVisible();
    await expect(page.getByText("Practice chart. The company and prices are invented.")).toBeVisible();
    for (const role of ["button", "slider"] as const) await expect(page.getByRole(role)).toHaveCount(0);
    // The course choice is plain HTML and CSS, so it stays and has to work.
    await expect(page.getByRole("radio")).toHaveCount(4);
    await page.getByRole("radio", { name: /Reading price action/ }).check({ force: true });
    await expect(page.getByRole("heading", { name: "Reading price action" })).toBeVisible();
    expect(asked.filter((url) => url.includes("tradingview"))).toEqual([]);
  });
});
