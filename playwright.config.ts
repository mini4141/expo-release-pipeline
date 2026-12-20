import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 240_000,
  workers: 1,
  reporter: [["list"], ["junit", { outputFile: "reports/playwright.xml" }], ["html", { outputFolder: "reports/playwright-report", open: "never" }]],
  use: { headless: true, viewport: { width: 900, height: 900 }, screenshot: "off" },
});
