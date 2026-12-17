import { type Page, expect, test } from "@playwright/test";
import { API } from "../stack";

const names = (page: Page) => page.locator(".course-list h2");

/** The page filters in the browser. The API has the same rules, so each checks the other. */
async function fromApi(query = ""): Promise<string[]> {
  const { items } = (await (await fetch(`${API}/api/v1/courses${query}`)).json()) as { items: { title: string }[] };
  return items.map((course) => course.title);
}

test("filters by market and level, keeps the choice in the link and clears it", async ({ page }) => {
  await page.goto("/courses");
  const all = await fromApi();
  expect(all.length).toBeGreaterThan(1);
  await expect(names(page)).toHaveText(all);

  await page.getByRole("group", { name: "Market" }).getByText("US", { exact: true }).click();
  await expect(names(page)).toHaveText(await fromApi("?market=us"));
  await expect(page).toHaveURL(/\/courses\?market=us$/);

  await page.getByRole("group", { name: "Level" }).getByText("Beginner").click();
  const both = await fromApi("?market=us&level=beginner");
  await expect(names(page)).toHaveText(both);
  await expect(page).toHaveURL(/\?market=us&level=beginner$/);
  await expect(page.getByRole("status")).toHaveText(`${both.length} course${both.length === 1 ? "" : "s"}`);

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(names(page)).toHaveText(await fromApi());
  await expect(page).toHaveURL(/\/courses$/);
});

test("opens filtered from a shared link and ignores values it does not know", async ({ page }) => {
  await page.goto("/courses?market=india&level=intermediate&hours=2");
  await expect(names(page)).toHaveText(await fromApi("?market=india&level=intermediate"));
  await expect(page.getByRole("radio", { name: "India" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Intermediate" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "2 hours" })).toBeChecked();

  await page.goto("/courses?market=moon&level=%3Cscript%3E&hours=99");
  await expect(names(page)).toHaveText(await fromApi());
});

test("the weekly hours change how long each course takes", async ({ page }) => {
  await page.goto("/courses");
  const weeks = page.locator(".course-pace b");
  await expect(weeks).toHaveText([/^4 weeks, about/, /^6 weeks, about/, /^3 weeks, about/, /^5 weeks, about/]);
  const { items } = (await (await fetch(`${API}/api/v1/courses`)).json()) as { items: { total_minutes: number }[] };
  for (const hours of [1, 2, 3, 4]) {
    await page.getByRole("group", { name: "How many hours a week do you have?" }).getByText(String(hours), { exact: true }).click();
    await expect(weeks).toHaveText(items.map((course) => {
      const count = Math.ceil(course.total_minutes / 60 / hours);
      return new RegExp(`^${count} week${count === 1 ? "" : "s"} at ${hours} hour`);
    }));
    await expect(page).toHaveURL(new RegExp(`hours=${hours}$`));
  }
});

test("filters and weekly hours work with the keyboard", async ({ page }) => {
  await page.goto("/courses");
  await page.getByRole("group", { name: "Market" }).getByRole("radio", { name: "All" }).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "US" })).toBeChecked();
  await expect(names(page)).toHaveText(await fromApi("?market=us"));
  await page.getByRole("radio", { name: "Suggested pace" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/market=us&hours=1$/);
});

test("a course in the list opens its page", async ({ page }) => {
  await page.goto("/courses");
  await page.getByRole("link", { name: "Risk and position sizing" }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Risk and position sizing");
});

test("a week in the lesson chart opens that week of the syllabus", async ({ page }) => {
  await page.goto("/courses/market-foundations");
  const week = page.getByRole("link", { name: /^Week 2/ }).or(page.locator("#syllabus summary").nth(1)).filter({ visible: true }).first();
  const details = page.locator("#syllabus details").nth(1);
  await expect(details).not.toHaveAttribute("open");
  await week.click();
  await expect(details).toHaveAttribute("open");
  await expect(details.locator("summary")).toBeFocused();
});
