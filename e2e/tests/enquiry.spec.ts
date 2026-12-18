import { type Page, expect, test } from "@playwright/test";
import { API, cleanUp, clearRateLimits, enquiriesFrom, newEmail } from "../stack";

// One browser uses about half of the allowance, so each starts with a fresh one.
test.beforeAll(clearRateLimits);
test.afterEach(cleanUp);

const ENDPOINT = `${API}/api/v1/enquiries`;
const send = (page: Page) => page.getByRole("button", { name: "Send message" }).click();

async function fill(page: Page, email: string) {
  await page.getByLabel("Your name").fill("E2E O'Brien राजेश");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("checkbox").check();
}

test("stores an enquiry and confirms it", async ({ page }) => {
  const email = newEmail();
  await page.goto("/contact");
  await fill(page, email);
  await page.getByLabel("Phone (optional)").fill("+91 98765-43210");
  await page.getByLabel("Course", { exact: true }).selectOption({ label: "Reading price action" });
  await page.getByLabel("Your question (optional)").fill("Is <b>this</b> right for me?");
  await send(page);

  await expect(page.getByRole("heading", { name: "Message sent" })).toBeFocused();
  expect(enquiriesFrom(email)).toEqual([
    `E2E O'Brien राजेश|${email}|+919876543210|Is <b>this</b> right for me?|reading-price-action|new|t`,
  ]);
  expect(page.url()).not.toContain("example.com");
});

test("a course page sends its own course", async ({ page }) => {
  const email = newEmail();
  await page.goto("/courses/us-stocks-from-india");
  await expect(page.getByLabel("Course", { exact: true })).toHaveValue("us-stocks-from-india");
  await fill(page, email);
  await send(page);
  await expect(page.getByRole("heading", { name: "Message sent" })).toBeVisible();
  expect(enquiriesFrom(email)).toEqual([`E2E O'Brien राजेश|${email}|-|-|us-stocks-from-india|new|t`]);
});

test("explains what is wrong, leads to each field and sends nothing", async ({ page }) => {
  let sent = 0;
  page.on("request", (request) => { if (request.url() === ENDPOINT) sent++; });
  await page.goto("/contact");
  await page.getByLabel("Email").fill("not-an-address");
  await page.getByLabel("Phone (optional)").fill("12");
  await send(page);

  const notice = page.getByRole("group", { name: "Fix 4 things to send your message" });
  await expect(notice).toBeFocused();
  for (const label of ["Your name", "Email", "Phone (optional)"]) {
    const field = page.getByLabel(label);
    await expect(field).toHaveAttribute("aria-invalid", "true");
    const error = page.locator(`#${(await field.getAttribute("aria-describedby"))?.split(" ").at(-1)}`);
    await expect(error).not.toBeEmpty();
  }
  await notice.getByRole("link", { name: "Enter 7 to 15 digits, or leave this blank." }).click();
  await expect(page.getByLabel("Phone (optional)")).toBeFocused();
  await page.getByLabel("Phone (optional)").fill("");
  await expect(page.getByRole("group", { name: "Fix 3 things to send your message" })).toBeVisible();
  expect(sent).toBe(0);
});

test("shows an error that only the API can find", async ({ page }) => {
  await page.goto("/contact");
  await fill(page, "person@nowhere.invalid"); // looks right, but no mail server can have it
  await send(page);
  await expect(page.getByRole("group", { name: "Fix 1 thing to send your message" })).toBeFocused();
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  expect(enquiriesFrom("person@nowhere.invalid")).toEqual([]);
});

test("a filled honeypot looks like success and stores nothing", async ({ page }) => {
  const email = newEmail();
  await page.goto("/contact");
  const trap = page.locator("input[name=website]");
  await expect(page.getByRole("textbox", { name: "Website" })).toHaveCount(0);
  await expect(trap).not.toBeInViewport();
  await fill(page, email);
  await trap.evaluate((input: HTMLInputElement) => { input.value = "http://spam.example"; });
  await send(page);
  await expect(page.getByRole("heading", { name: "Message sent" })).toBeVisible();
  expect(enquiriesFrom(email)).toEqual([]);
});

test("keeps the answers when the API cannot be reached, then sends them", async ({ page }) => {
  const email = newEmail();
  await page.goto("/contact");
  await page.route(ENDPOINT, (route) => route.abort());
  await fill(page, email);
  await send(page);
  await expect(page.getByRole("group", { name: "We could not confirm that your message was sent." })).toBeFocused();
  await expect(page.getByLabel("Email")).toHaveValue(email);
  await expect(page.getByRole("checkbox")).toBeChecked();

  await page.unroute(ENDPOINT);
  await send(page);
  await expect(page.getByRole("heading", { name: "Message sent" })).toBeVisible();
  expect(enquiriesFrom(email)).toHaveLength(1);
});

test("a server error reads as not sent", async ({ page }) => {
  await page.goto("/contact");
  await page.route(ENDPOINT, (route) => route.fulfill({ status: 500, body: "<h1>oops</h1>" }));
  await fill(page, newEmail());
  await send(page);
  await expect(page.getByRole("group", { name: "We could not confirm that your message was sent." })).toBeFocused();
});
