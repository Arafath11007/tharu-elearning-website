import AxeBuilder from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";
import { type ChartSource, REAL_SOURCE, TEST_LICENCE, loadRealPrices, removeRealPrices, restoreDataMode, setChartSource, setDataMode } from "../stack";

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

// These change the source in the database and put it back. One worker runs the tests, so nothing else sees the change.
const watchTradingView = (page: Page) => {
  const asked: string[] = [];
  page.on("request", (request) => { if (TRADINGVIEW.test(request.url())) asked.push(request.url()); });
  return asked;
};

test.describe("with the chart off", () => {
  let before: ChartSource;
  test.beforeAll(async () => { before = await setChartSource("off"); });
  test.afterAll(async () => { if (before) await setChartSource(before); });

  test("Home shows the practice chart and asks TradingView and our prices for nothing", async ({ page }) => {
    const asked = watchTradingView(page);
    const bars: string[] = [];
    page.on("request", (request) => { if (request.url().includes("/market/bars")) bars.push(request.url()); });
    await page.goto("/");
    await expect(plot(page)).toHaveAttribute("data-state", "practice");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1500);
    expect(asked).toEqual([]);
    expect(bars).toEqual([]);
    await expect(page.getByRole("button", { name: /^Company shown/ })).toHaveCount(0);
  });
});

const measureShift = async (page: Page) => {
  await page.addInitScript(() => {
    (window as unknown as { shift: number }).shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
        if (!entry.hadRecentInput) (window as unknown as { shift: number }).shift += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  for (const width of [360, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    const top = await plot(page).evaluate((node) => node.getBoundingClientRect().top);
    await expect(plot(page)).toHaveAttribute("data-state", "ready", { timeout: 15_000 });
    await page.waitForTimeout(500);
    expect(await plot(page).evaluate((node) => node.getBoundingClientRect().top), `${width} px`).toBe(top);
    const shift = await page.evaluate(() => (window as unknown as { shift: number }).shift);
    console.log(`layout shift at ${width}: ${shift.toFixed(4)}`);
    expect(shift, `${width} px`).toBeLessThan(0.01);
  }
};
const wideWindow = (page: Page) => (page.viewportSize()?.width ?? 0) >= 768;

// The seed's sample prices, which the site shows until the owner switches to real prices.
test.describe("with our own chart and sample prices", () => {
  let before: ChartSource;
  test.beforeAll(async () => { before = await setChartSource("own"); });
  test.afterAll(async () => { if (before) await setChartSource(before); });

  test("says the prices are not real, names no source, and asks TradingView for nothing", async ({ page }) => {
    const asked = watchTradingView(page);
    await page.goto("/");
    await expect(plot(page)).toHaveAttribute("data-state", "ready", { timeout: 15_000 });
    await expect(plot(page).locator(".own-chart canvas").first()).toBeVisible();
    await expect(page.getByRole("img", { name: /^Sample company A, invented prices$/ })).toBeAttached();
    const note = page.locator(".chart-note").filter({ visible: true });
    const wide = wideWindow(page);
    await expect(note.locator("> span").filter({ visible: true })).toHaveText(wide
      ? "Invented company and prices. An example for learning to read a chart, not a recommendation. Chart software: TradingView Lightweight Charts."
      : "Invented company and prices. Not a recommendation. Chart software: TradingView.");
    await expect(note.getByRole("link", { name: wide ? "TradingView Lightweight Charts" : "TradingView", exact: true })).toBeVisible();
    await expect(page.locator("iframe")).toHaveCount(0);
    await page.getByRole("button", { name: /^Move/ }).click();
    await expect(page.getByRole("button", { name: "Done" })).toBeFocused();
    await page.waitForLoadState("networkidle");
    expect(asked).toEqual([]);
  });

  test("the chart does not move when its prices and caption arrive", async ({ page }) => measureShift(page));

  test("the picker lists only invented companies, labelled as invented", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /^Company shown/ }).click();
    const list = page.getByRole("dialog");
    await expect(list.getByText("Invented companies with invented prices, for learning to read a chart.", { exact: false })).toBeVisible();
    await expect(list.getByRole("option")).toHaveCount(8);
    await expect(list.getByRole("option", { name: /^Sample company A/ }).first()).toBeAttached();
  });

  test("when our prices do not arrive, the practice chart takes over", async ({ page }) => {
    await page.route(/\/api\/v1\/market\/bars/, (route) => route.abort());
    await page.goto("/");
    await expect(plot(page)).toHaveAttribute("data-state", "practice", { timeout: 15_000 });
    await expect(page.getByRole("button", { name: "Try the market chart again" })).toBeVisible();
  });
});

test.describe("with our own chart and real prices", () => {
  let source: ChartSource;
  let data: string;
  test.beforeAll(async () => {
    loadRealPrices("india", "BSE:ASIANPAINT");
    data = await setDataMode("real");
    source = await setChartSource("own");
  });
  test.afterAll(async () => {
    removeRealPrices();
    if (data) await restoreDataMode(data);
    if (source) await setChartSource(source);
  });

  test("shows the date, the provider and the credit line exactly as typed", async ({ page }) => {
    await page.goto("/");
    await expect(plot(page)).toHaveAttribute("data-state", "ready", { timeout: 15_000 });
    const note = page.locator(".chart-note").filter({ visible: true });
    const credit = TEST_LICENCE.attribution;
    await expect(note).toContainText(wideWindow(page)
      ? `at least 35 days old, adjusted for splits. An example, not a recommendation. ${credit} Chart software: TradingView Lightweight Charts.`
      : `35+ days old, split-adjusted. Not a recommendation. ${credit} Chart software: TradingView.`);
    await expect(note).toContainText(/^Daily prices to \d+ \w{3} 2026/);
    await expect(page.getByRole("img", { name: /^Asian Paints, daily prices in rupees to / })).toBeAttached();
  });

  test("the chart does not move when its prices and caption arrive", async ({ page }) => measureShift(page));

  test("a company without prices says so, and another can be chosen", async ({ page }) => {
    await page.goto("/");
    await expect(plot(page)).toHaveAttribute("data-state", "ready", { timeout: 15_000 });
    await page.getByRole("button", { name: /^Company shown/ }).click();
    await page.getByRole("option", { name: /^Axis Bank/ }).click();
    await expect(page.locator(".chart-note", { hasText: "No prices loaded yet for Axis Bank. Choose another company. Below is a practice chart with an invented company and prices." })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Move/ })).toHaveCount(0);
    await expect(page.locator(".practice")).toBeVisible();
    await page.getByRole("button", { name: /^Company shown/ }).click();
    await page.getByRole("option", { name: /^Asian Paints/ }).click();
    await expect(plot(page)).toHaveAttribute("data-state", "ready");
  });

  test("when our prices do not arrive, the practice chart takes over", async ({ page }) => {
    await page.route(/\/api\/v1\/market\/bars/, (route) => route.abort());
    await page.goto("/");
    await expect(plot(page)).toHaveAttribute("data-state", "practice", { timeout: 15_000 });
    await expect(page.getByRole("button", { name: "Try the market chart again" })).toBeVisible();
  });
});

test.describe("with real prices licensed for India only", () => {
  let source: ChartSource;
  let data: string;
  test.beforeAll(async () => {
    loadRealPrices("india", "BSE:ASIANPAINT");
    data = await setDataMode("real", { india: true, us: false });
    source = await setChartSource("own");
  });
  test.afterAll(async () => {
    removeRealPrices();
    if (data) await restoreDataMode(data);
    if (source) await setChartSource(source);
  });

  test("India shows real prices and the US invented ones, each with its own caption", async ({ page }) => {
    await page.goto("/");
    await expect(plot(page)).toHaveAttribute("data-state", "ready", { timeout: 15_000 });
    await expect(page.getByRole("img", { name: /^Asian Paints, daily prices in rupees to / })).toBeAttached();
    const note = page.locator(".chart-note").filter({ visible: true });
    await expect(note).toContainText(TEST_LICENCE.attribution);
    await expect(note).not.toContainText(REAL_SOURCE);
    await page.getByRole("group", { name: "Market", exact: true }).getByLabel("US").check({ force: true });
    await expect(page.getByRole("img", { name: /^Sample company A, invented prices$/ })).toBeAttached({ timeout: 15_000 });
    await expect(note).toContainText("Invented company and prices.");
    await expect(note).not.toContainText("Source:");
  });
});

test("the TradingView picker lists only real companies", async ({ page }) => {
  await page.route(TRADINGVIEW, (route) => route.abort());
  await page.goto("/");
  await page.getByRole("button", { name: /^Company shown/ }).click();
  const list = page.getByRole("dialog");
  await expect(list.getByRole("option")).toHaveCount(44);
  await expect(list.getByRole("option", { name: /^Sample company/ })).toHaveCount(0);
  await expect(list.getByText("India, BSE")).toBeVisible();
});
