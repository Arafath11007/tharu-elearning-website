import AxeBuilder from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";

const TRADINGVIEW = /^https:\/\/([\w-]+\.)*tradingview(-widget)?\.com\//;
const plot = (page: Page) => page.locator(".plot");

// Needs the internet. If this alone fails, TradingView has changed the messages that components/market-chart.tsx listens for.
test("the real chart draws and is credited", async ({ page }) => {
  await page.goto("/");
  await expect(plot(page)).toHaveAttribute("data-state", "ready", { timeout: 25_000 });
  await expect(page.locator(".chart-note").getByRole("link", { name: "TradingView", exact: true })).toBeVisible();
  await expect(page.locator(".chart-note").filter({ visible: true })).toContainText("not a recommendation");
});

test("Move the chart lets the visitor reach the chart, and Done gives the page back", async ({ page }) => {
  await page.goto("/");
  await expect(plot(page)).toHaveAttribute("data-state", "ready", { timeout: 25_000 });
  await plot(page).evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
  const under = () => plot(page).evaluate((node) => {
    const box = node.getBoundingClientRect();
    return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.tagName;
  });
  expect(await under()).not.toBe("IFRAME");
  await page.getByRole("button", { name: /^Move/ }).click();
  await expect.poll(under).toBe("IFRAME");
  await page.getByRole("button", { name: "Done" }).click();
  expect(await under()).not.toBe("IFRAME");
});

test("after a click inside the moving chart, Tab still leads out of it", async ({ page }) => {
  await page.goto("/");
  await expect(plot(page)).toHaveAttribute("data-state", "ready", { timeout: 25_000 });
  await plot(page).evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.getByRole("button", { name: /^Move/ }).click();
  const box = (await plot(page).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  const inFrame = () => page.evaluate(() => document.activeElement?.tagName === "IFRAME");
  let left = false;
  for (let press = 0; press < 30 && !left; press++) {
    await page.keyboard.press("Tab");
    left = !(await inFrame());
  }
  expect(left).toBe(true);
});

test("a chart that loads but gets no prices becomes the practice chart", async ({ page }) => {
  await page.routeWebSocket(/tradingview/, (socket) => socket.close());
  await page.goto("/");
  await expect(plot(page)).toHaveAttribute("data-state", "practice", { timeout: 20_000 });
});

test("Move the chart moves nothing else", async ({ page }) => {
  await page.route(TRADINGVIEW, (route) => route.fulfill({
    contentType: "text/html", body: "<script>parent.postMessage({ name: 'quoteUpdate' }, '*')</script>",
  }));
  for (const width of [360, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expect(plot(page)).toHaveAttribute("data-state", "ready");
    const before = await plot(page).boundingBox();
    await page.getByRole("button", { name: /^Move/ }).click();
    await expect(page.getByRole("button", { name: "Done" })).toBeVisible();
    expect((await plot(page).boundingBox())!.y, `${width} px`).toBeCloseTo(before!.y, 1);
  }
});

test("the practice chart shows when the site's scripts do not arrive", async ({ page }) => {
  await page.route(/\/_next\/static\/.*\.js/, (route) => route.abort());
  await page.goto("/");
  await expect(page.locator(".practice")).toBeVisible();
  await expect(page.locator(".plot-loading")).toBeHidden();
  await expect(page.getByRole("button", { name: /^Company shown/ })).toBeHidden();
  await expect(page.getByText("Practice chart. The company and prices are invented.")).toBeVisible();
});

test("the company list passes axe on a phone", async ({ page }) => {
  await page.route(TRADINGVIEW, (route) => route.abort());
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: /^Company shown/ }).click();
  const { violations } = await new AxeBuilder({ page }).include("dialog").analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
});

test("the company list can be read in a very low window", async ({ page }) => {
  await page.route(TRADINGVIEW, (route) => route.abort());
  await page.setViewportSize({ width: 320, height: 256 });
  await page.goto("/");
  await page.getByRole("button", { name: /^Company shown/ }).click();
  await page.getByRole("option", { name: /^Walmart/ }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("option", { name: /^Walmart/ })).toBeInViewport({ ratio: 1 });
});

test("a blocked chart becomes a labelled practice chart, and can be tried again", async ({ page }) => {
  await page.clock.install();
  await page.route(TRADINGVIEW, (route) => route.abort());
  await page.goto("/");
  await expect(plot(page)).toHaveAttribute("data-state", /loading|idle/);
  const before = await plot(page).boundingBox();
  for (let second = 0; second < 18; second++) await page.clock.runFor(1000);
  await expect(plot(page)).toHaveAttribute("data-state", "practice");
  expect((await plot(page).boundingBox())!.height).toBeCloseTo(before!.height, 1);
  await expect(page.getByText("The market chart did not load. This is a practice chart: the company and prices are invented.")).toBeVisible();
  await page.getByRole("button", { name: "Try the market chart again" }).click();
  await expect(plot(page)).toHaveAttribute("data-state", "loading");
});

test("a company is chosen with the keyboard, and its market sets the page's colours", async ({ page }) => {
  await page.route(TRADINGVIEW, (route) => route.abort());
  await page.goto("/");
  const button = page.getByRole("button", { name: /^Company shown/ });
  await button.focus();
  await page.keyboard.press("Enter");
  const list = page.getByRole("dialog", { name: "Choose a company" });
  await expect(list.getByRole("option")).toHaveCount(44);
  await list.getByRole("combobox").focus();
  await page.keyboard.type("nvid");
  await expect(list.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(list).toBeHidden();
  await expect(button).toBeFocused();
  await expect(button).toContainText("Nvidia");
  await expect(page.locator("html")).toHaveAttribute("data-market", "us");
  await expect(page.getByTitle("Nvidia, daily price chart by TradingView")).toBeAttached();
});

test("Escape closes the list and gives the focus back", async ({ page }) => {
  await page.route(TRADINGVIEW, (route) => route.abort());
  await page.goto("/");
  const button = page.getByRole("button", { name: /^Company shown/ });
  await button.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(button).toBeFocused();
});

test("only Home asks TradingView for anything", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => { if (TRADINGVIEW.test(request.url())) asked.push(request.url()); });
  for (const path of ["/about", "/courses", "/courses/market-foundations", "/contact"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  expect(asked).toEqual([]);
});

test("a dismissed announcement stays away", async ({ page }) => {
  await page.goto("/about");
  const bar = page.getByRole("region", { name: "Announcement" });
  await bar.getByRole("button", { name: "Dismiss announcement" }).click();
  await expect(bar).toBeHidden();
  await page.goto("/courses");
  await expect(bar).toBeHidden();
});
