import { expect, test } from "@playwright/test";

// Without a session, nothing but the login page is reachable. Needs no database.

test("the home page sends you to sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL("/login");
});

test("a deep link comes back after sign-in", async ({ page }) => {
  await page.goto("/settings/security");
  await expect(page).toHaveURL("/login?next=%2Fsettings%2Fsecurity");
});

test("API routes answer 401, not a redirect", async ({ request }) => {
  const response = await request.get("/api/anything", { maxRedirects: 0 });
  expect(response.status()).toBe(401);
});

test("a forged session cookie gets past the proxy but not the page", async ({ page, context, baseURL }) => {
  await context.addCookies([
    { name: "better-auth.session_token", value: "forged.value", url: baseURL! },
  ]);
  await page.goto("/settings/security");
  await expect(page.getByRole("heading", { name: "Security" })).toHaveCount(0);
  await expect(page).toHaveURL(/\/login/);
});

test("the login page offers passkey and email link", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Sign in with a passkey" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByRole("button", { name: "Email me a link" })).toBeVisible();
});

test("a failed sign-up explains itself", async ({ page }) => {
  await page.goto("/login?error=SIGN_UP_NOT_ALLOWED");
  // Filtered by text: Next's route announcer is an (empty) alert too.
  await expect(page.getByRole("alert").filter({ hasText: "This email can't sign up for this app." })).toBeVisible();
});
