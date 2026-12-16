import { defineConfig, devices } from "@playwright/test";
import { SITE } from "./stack";

// One worker: the tests share a database and a rate limit of 10 enquiries in 10 minutes.
export default defineConfig({
  testDir: "./tests",
  globalSetup: "./global-setup.ts",
  globalTeardown: "./global-teardown.ts",
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: SITE, trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"], testIgnore: /(last|large)-.*/ },
    { name: "firefox", use: devices["Desktop Firefox"], testIgnore: /(last|large)-.*/ },
    { name: "webkit", use: devices["Desktop Safari"], testIgnore: /(last|large)-.*/ },
    { name: "phone", use: { ...devices["Pixel 7"], viewport: { width: 360, height: 740 } }, testIgnore: /(last|large)-.*/ },
    // A visitor who doubled the text size in the browser. Firefox has a setting a test can change.
    {
      name: "large-text", testMatch: /large-.*/,
      use: { ...devices["Desktop Firefox"], launchOptions: { firefoxUserPrefs: { "font.size.variable.x-western": 32 } } },
    },
    // These use up the rate limit or change what the site shows, so they run after the others.
    { name: "last", use: devices["Desktop Chrome"], testMatch: /last-.*/ },
  ],
});
