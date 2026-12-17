import AxeBuilder from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";
import { DRAFT_COURSE, addCourse, cleanUp } from "../stack";

const COURSES = ["market-foundations", "reading-price-action", "risk-and-position-sizing", "us-stocks-from-india"];
const PAGES = [
  "/", "/about", "/courses", ...COURSES.map((slug) => `/courses/${slug}`),
  "/contact", "/disclaimer", "/privacy", "/terms", "/refunds", "/no-such-page",
];

async function violations(page: Page) {
  const { violations: found } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  // A target with more than one part is inside a frame. The only frame is TradingView's page, which is not ours to fix.
  return found
    .map(({ id, nodes }) => ({ id, ours: nodes.filter((node) => node.target.length === 1) }))
    .filter(({ ours }) => ours.length)
    .map(({ id, ours }) => `${id}: ${ours.map((node) => node.target.join(" ")).join(", ")}`);
}

for (const path of PAGES) {
  test(`${path} passes axe, fits its width and loads cleanly`, async ({ page, browserName }) => {
    // Motion that is still running gives axe half-faded colours.
    await page.emulateMedia({ reducedMotion: "reduce" });
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("console", (message) => { // TradingView's page in the frame logs errors of its own.
      if (message.type() === "error" && !/tradingview/i.test(message.location().url + message.text())) problems.push(message.text()); });
    const response = await page.goto(path);
    // The market chart on Home streams prices, so that page never goes quiet.
    if (path === "/") await expect(page.locator(".plot")).toHaveAttribute("data-state", /ready|practice/, { timeout: 25_000 });
    else await page.waitForLoadState("networkidle");
    expect(await violations(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("contentinfo")).toContainText("you can lose money");

    if (path === "/no-such-page") {
      expect(response?.status()).toBe(404);
      expect(problems.filter((text) => !text.includes("404"))).toEqual([]);
    } else {
      expect(response?.status()).toBe(200);
      expect(problems).toEqual([]);
    }
  });
}

test("open sections, form errors and a filtered list pass axe", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/courses/reading-price-action");
  await page.getByRole("button", { name: "Open all weeks" }).click();
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("group", { name: /^Fix/ })).toBeVisible();
  expect(await violations(page)).toEqual([]);
  await page.goto("/courses?market=us&level=beginner&hours=1");
  await expect(page.getByRole("button", { name: "Clear filters" })).toBeVisible();
  expect(await violations(page)).toEqual([]);
});

for (const slug of COURSES) {
  test(`${slug} shows the risk notice beside the price`, async ({ page }) => {
    await page.goto(`/courses/${slug}`);
    await expect(page.getByRole("complementary", { name: "Price and course facts" }).getByText("you can lose money")).toBeVisible();
  });
}

test("unknown and draft courses are 404, and a draft is listed nowhere", async ({ page }) => {
  const unknown = await page.goto("/courses/there-is-no-such-course");
  expect(unknown?.status()).toBe(404);
  addCourse(DRAFT_COURSE, "draft", "Hidden draft");
  try {
    const draft = await page.goto(`/courses/${DRAFT_COURSE}`);
    expect(draft?.status()).toBe(404);
    await expect(page.getByText("Hidden draft")).toHaveCount(0);
    await page.goto("/courses");
    await expect(page.getByText("Hidden draft")).toHaveCount(0);
  } finally {
    cleanUp();
  }
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  for (const path of ["/no-such-page", "/courses/there-is-no-such-course"]) {
    test(`${path} still explains itself`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page is missing");
    });
  }
});
