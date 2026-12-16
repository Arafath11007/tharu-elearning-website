import { expect, test } from "@playwright/test";

test("the chart can be replayed with the keyboard alone", async ({ page }) => {
  await page.goto("/");
  const slider = page.getByRole("slider", { name: "Day in the example" });
  await expect(slider).toHaveAttribute("aria-valuetext", /^Day 24 of 24, closed at ₹388\.00/);
  await slider.focus();
  await page.keyboard.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", /^Day 1 of 24/);
  await expect(page.getByText("No order yet.").first()).toBeVisible();

  for (const [day, name] of [[9, "Stop-loss"], [10, "Entry"], [15, "Exit"]] as const) {
    await page.keyboard.press("PageUp");
    await expect(slider).toHaveValue(String(day));
    await expect(slider).toHaveAttribute("aria-valuetext", new RegExp(`${name}\\.$`));
    await expect(page.locator(".replay-note[data-active]")).toContainText(`${name}, day ${day}`);
  }
  await page.keyboard.press("ArrowLeft");
  await expect(slider).toHaveValue("14");
  await page.keyboard.press("End");
  await expect(slider).toHaveValue("24");
});

test("the example switches with the arrow keys and stays labelled", async ({ page }) => {
  await page.goto("/");
  const chart = page.locator("figure.replay");
  await expect(chart.getByText("Illustrative example, not a recommendation")).toBeVisible();
  await chart.getByRole("radio", { name: "India example" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(chart.getByRole("heading")).toContainText("Quilmere Tools");
  await expect(chart.getByText("Illustrative example, not a recommendation")).toBeVisible();
});

test("the text version holds every price and note", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Read this trade as text").click();
  const table = page.getByRole("table", { name: /Synthetic prices of TILVARA/ });
  await expect(table.getByRole("row")).toHaveCount(25);
  await expect(table.getByRole("row").nth(15)).toContainText("15, exit");
  await expect(page.getByText("200 × 412 = ₹82,400")).toBeVisible();
});

test("reduced motion shows the finished chart at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const moving = await page.evaluate(() =>
    document.getAnimations().filter((animation) => {
      const { duration, delay } = animation.effect!.getComputedTiming();
      return Number(duration) + (delay ?? 0) > 1;
    }).length);
  expect(moving).toBe(0);
});
