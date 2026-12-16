import { type Page, expect, test } from "@playwright/test";
import { API } from "../stack";

// Nothing is saved here. These check what only a browser does with the admin's forms.
test.beforeEach(async ({ page }) => {
  await page.goto(`${API}/admin/login`);
  await page.getByLabel("Name").fill(process.env.ADMIN_USERNAME ?? "admin");
  await page.getByLabel("Password").fill(process.env.ADMIN_PASSWORD ?? "dev-only-admin");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Common jobs" })).toBeVisible();
});

const refusedByBrowser = (page: Page) =>
  page.locator("form.form-page").evaluate((form: HTMLFormElement) =>
    [...form.elements].filter((field) => !(field as HTMLInputElement).checkValidity()).map((field) => field.id || (field as HTMLInputElement).name));

test("the browser lets a timetable entry be saved for some days of the week", async ({ page }) => {
  await page.goto(`${API}/admin/schedule-block/create`);
  await page.getByLabel("Name").fill("Not saved");
  await page.getByLabel("Friday").check();
  await page.getByLabel("Starts").fill("18:00");
  await page.getByLabel("Ends").fill("19:00");
  expect(await refusedByBrowser(page)).toEqual([]);
});

test("rows on the profile page can be added, moved and removed", async ({ page }) => {
  await page.goto(`${API}/admin/profile/list`);
  await page.locator("table a[href*='/profile/edit/']").last().click();
  const box = page.locator("#approach");
  const titles = box.locator("[data-rows-item] input");
  const before = await titles.evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value));
  await box.getByRole("button", { name: "Add another" }).click();
  await expect(titles.last()).toBeFocused();
  await titles.last().fill("New rule");
  await box.getByRole("button", { name: "Move up" }).last().click();
  await expect(titles.nth(before.length - 1)).toHaveValue("New rule");
  await box.getByRole("button", { name: "Remove" }).nth(before.length - 1).click();
  await expect(titles).toHaveCount(before.length);
  expect(await titles.evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value))).toEqual(before);
});

test("a new photo takes the placeholder mark off, and a file over 5 MB is refused before sending", async ({ page }) => {
  await page.goto(`${API}/admin/profile/list`);
  await page.locator("table a[href*='/profile/edit/']").last().click();
  const photo = page.locator("input[name=photo_url]");
  const mark = page.getByLabel('Show as "Placeholder photo"');
  await mark.check();
  await photo.setInputFiles({ name: "large.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(5 * 1024 * 1024 + 1) });
  expect(await photo.evaluate((input: HTMLInputElement) => input.validationMessage)).toContain("larger than 5 MB");
  await expect(mark).toBeChecked();
  await photo.setInputFiles({ name: "small.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(1024) });
  expect(await refusedByBrowser(page)).toEqual([]);
  await expect(mark).not.toBeChecked();
  await photo.setInputFiles([]);
  await expect(mark).toBeChecked();
});

test("the question before removing a course names it and what goes with it", async ({ page }) => {
  await page.goto(`${API}/admin/course/list`);
  const row = page.locator("tbody tr").first();
  const title = (await row.locator("[data-entry-title]").innerText()).trim();
  await row.locator("[data-bs-target='#modal-delete']").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(`Remove "${title}"?`);
  await expect(dialog).toContainText("Its weeks, lessons and questions will be removed too.");
  // The dialog ignores clicks until it has finished opening.
  await expect(async () => {
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden({ timeout: 1000 });
  }).toPass();
});

test("the enquiries list leaves room for the enquiries on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(`${API}/admin/enquiry/list`);
  const width = await page.locator("table").evaluate((table) => table.parentElement!.clientWidth);
  expect(width).toBeGreaterThan(300);
});
