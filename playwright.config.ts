import { defineConfig, devices } from "@playwright/test";

const PORT = 3000;
const baseURL = `http://localhost:${PORT}`;
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // Fail the CI run if someone left a `test.only` in the code
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    // Record a trace when a test fails and is retried, to debug CI failures
    trace: "on-first-retry",
  },
  projects: [
    {
      // The app is used mainly from a phone: test at ~390px wide, like CLAUDE.md asks
      name: "mobile",
      use: { ...devices["iPhone 15"] },
    },
  ],
  webServer: {
    // CI tests the production build (closer to what users get); locally the dev server is faster
    command: isCI ? "pnpm build && pnpm start" : "pnpm dev",
    url: baseURL,
    reuseExistingServer: !isCI,
    timeout: 180_000,
  },
});
