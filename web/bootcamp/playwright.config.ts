import { defineConfig } from "@playwright/test";

// End-to-end tests, run in the dev container's -playwright image (web_dev_start playwright:
// true, then web_run npx playwright test). VANTAGE_URL is the API's URL.
export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  // Outside `/app` (the frontend folder): results written inside it set off the watch
  // build, whose new `dist/` reloads the page under test, in a loop.
  outputDir: "/tmp/playwright-results",
  reporter: [["list"], ["html", { outputFolder: "/tmp/playwright-report", open: "never" }]],
  use: { baseURL: process.env.VANTAGE_URL, viewport: { width: 1440, height: 900 } },
});
