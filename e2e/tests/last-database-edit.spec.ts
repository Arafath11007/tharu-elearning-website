import { expect, test } from "@playwright/test";
import { PUBLIC_COURSE, addCourse, cleanUp, refreshSite, sql } from "../stack";

test.afterAll(async () => {
  cleanUp();
  await refreshSite();
});

test("a course edited in the database reaches the site after 60 seconds", async ({ page }) => {
  test.setTimeout(150_000);
  addCourse(PUBLIC_COURSE, "published", "Before the edit");
  await refreshSite();
  const path = `/courses/${PUBLIC_COURSE}`;
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Before the edit");

  sql(`UPDATE courses SET title = 'After the edit' WHERE slug = '${PUBLIC_COURSE}'`);
  await page.waitForTimeout(61_000);
  await page.goto(path); // may still show the old page, and starts the refresh
  await page.waitForTimeout(3_000);
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("After the edit");
});
