import { expect, test } from "@playwright/test";
import { API, cleanUp, clearRateLimits, enquiriesFrom, newEmail } from "../stack";

test.beforeAll(clearRateLimits);
test.afterAll(async () => {
  cleanUp();
  await clearRateLimits();
});

test("the eleventh enquiry is refused, and the form says how long to wait", async ({ page, request }) => {
  const email = newEmail();
  for (let count = 1; count <= 10; count++) {
    const response = await request.post(`${API}/api/v1/enquiries`, { data: { name: "E2E limit", email, consent: true } });
    expect(response.status()).toBe(201);
  }
  const late = newEmail();
  await page.goto("/contact");
  await page.getByLabel("Your name").fill("E2E late");
  await page.getByLabel("Email").fill(late);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Send message" }).click();
  const notice = page.getByRole("group", { name: "Too many messages came from your network." });
  await expect(notice).toBeFocused();
  await expect(notice).toContainText(/Wait \d+ minutes/);
  await expect(page.getByLabel("Email")).toHaveValue(late);
  expect(enquiriesFrom(email)).toHaveLength(10);
  expect(enquiriesFrom(late)).toHaveLength(0);
});
