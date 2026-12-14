import { loadEnvConfig } from "@next/env";
import { defineConfig, devices } from "@playwright/test";

// Load .env.local like Next does, so tests and the app see the same values.
loadEnvConfig(process.cwd());

// Signed-out tests need no database: the app only parses DATABASE_URL until a query runs.
// Fill in placeholders for whatever isn't set, so `pnpm test:e2e` works on a fresh clone and in CI.
// Signed-in tests need a real database: see e2e/support/test-auth.ts.
const e2eEnv = {
  DATABASE_URL: process.env.DATABASE_URL || "postgresql://placeholder:placeholder@localhost/placeholder",
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET || "e2e-only-secret-not-for-real-use-0000000000",
  AUTH_ALLOWED_EMAILS: process.env.AUTH_ALLOWED_EMAILS || "e2e@example.com",
};
Object.assign(process.env, e2eEnv);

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
    env: e2eEnv,
    timeout: 180_000,
  },
});
