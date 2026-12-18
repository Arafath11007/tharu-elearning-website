import { type Page, expect, test } from "@playwright/test";
import { API } from "../stack";

// Saves Rajesh's profile through the admin, and puts every changed field back, whatever happens in between.
const bar = (page: Page) => page.getByRole("region", { name: "Announcement" });

async function openProfile(page: Page) {
  await page.goto(`${API}/admin/profile/list`);
  if (page.url().includes("/login")) {
    await page.getByLabel("Name").fill(process.env.ADMIN_USERNAME ?? "admin");
    await page.getByLabel("Password").fill(process.env.ADMIN_PASSWORD ?? "dev-only-admin");
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL((url) => !url.pathname.includes("login"));
    await page.goto(`${API}/admin/profile/list`);
  }
  await page.locator("table a[href*='/profile/edit/']").last().click();
}

type Settings = { text?: string; label?: string; path?: string; chart?: "off" | "tradingview" | "own" };
async function fill(page: Page, { text, label, path, chart }: Settings) {
  await openProfile(page);
  if (text !== undefined) await page.locator("[name=announcement_text]").fill(text);
  if (label !== undefined) await page.locator("[name=announcement_link_label]").fill(label);
  if (path !== undefined) await page.locator("[name=announcement_link_path]").fill(path);
  if (chart !== undefined) await page.locator("[name=market_chart_source]").selectOption(chart);
  await page.getByRole("button", { name: "Save", exact: true }).click();
}
async function save(page: Page, settings: Settings) {
  await fill(page, settings);
  await page.waitForURL(/\/profile\/list/);
}

let before: Required<Settings>;
test.beforeEach(async ({ page }) => {
  await openProfile(page);
  before = {
    text: await page.locator("[name=announcement_text]").inputValue(),
    label: await page.locator("[name=announcement_link_label]").inputValue(),
    path: await page.locator("[name=announcement_link_path]").inputValue(),
    chart: await page.locator("[name=market_chart_source]").inputValue() as Required<Settings>["chart"],
  };
});
test.afterEach(async ({ browser }) => {
  const context = await browser.newContext();
  await save(await context.newPage(), before);
  await context.close();
});

test("with the market chart switched off, Home is complete and nothing asks TradingView", async ({ page, context }) => {
  await save(page, { chart: "off" });
  const visitor = await context.newPage();
  const asked: string[] = [];
  visitor.on("request", (request) => { if (/tradingview/i.test(new URL(request.url()).hostname)) asked.push(request.url()); });
  await visitor.goto("/");
  await expect(visitor.locator(".plot")).toHaveAttribute("data-state", "practice");
  await expect(visitor.getByText("Practice chart. The company and prices are invented.")).toBeVisible();
  await visitor.getByRole("group", { name: "Market", exact: true }).getByLabel("US").check({ force: true });
  await visitor.getByRole("group", { name: "Market", exact: true }).getByLabel("India").check({ force: true });
  await visitor.mouse.wheel(0, 4000);
  await visitor.waitForTimeout(4000);
  await visitor.goto("/about");
  await visitor.getByRole("banner").getByRole("link", { name: /EduFex/ }).click();
  await expect(visitor.locator(".plot")).toHaveAttribute("data-state", "practice");
  await visitor.waitForTimeout(3000);
  expect(asked).toEqual([]);
  await expect(visitor.locator("iframe, link[href*=tradingview]")).toHaveCount(0);
  await expect(visitor.getByRole("button", { name: /^Company shown/ })).toHaveCount(0);
});

test("the announcement follows the admin: new text returns after a dismissal, and blank text leaves no bar", async ({ page, context }) => {
  const visitor = await context.newPage();
  await save(page, { text: "First test line.", label: "Ask a question", path: "/contact" });
  await visitor.goto("/about");
  await expect(bar(visitor)).toContainText("First test line.");
  await expect(bar(visitor).getByRole("link", { name: "Ask a question" })).toHaveAttribute("href", "/contact");
  await bar(visitor).getByRole("button", { name: "Dismiss announcement" }).click();
  await visitor.reload();
  await expect(bar(visitor)).toBeHidden();

  await save(page, { text: "Second test line </script><b>&\" 'x'", label: "", path: "" });
  await visitor.goto("/about");
  await expect(bar(visitor)).toContainText("Second test line </script><b>&\" 'x'");
  await expect(bar(visitor).getByRole("link")).toHaveCount(0);
  await bar(visitor).getByRole("button", { name: "Dismiss announcement" }).click();
  await visitor.reload();
  await expect(bar(visitor)).toBeHidden();

  await save(page, { text: "" });
  await visitor.goto("/about");
  await expect(bar(visitor)).toHaveCount(0);
  expect((await visitor.getByRole("banner").boundingBox())?.y).toBe(0);
});

test("a half-filled announcement link is refused with a reason", async ({ page }) => {
  await fill(page, { label: "", path: "/courses" });
  await expect(page.getByText("Add the link words, or empty the link page too.")).toBeVisible();
  await fill(page, { label: "See the courses", path: "" });
  await expect(page.getByText("Add the link page, or empty the link words too.")).toBeVisible();
  await fill(page, { label: "See", path: "https://evil.example" });
  await expect(page.getByText(/Enter a page of this site/)).toBeVisible();
});
