import { expect, test } from "@playwright/test";

test("login page loads on a phone-sized screen", async ({ page }) => {
  await page.goto("/login");

  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();

  // Mobile-first check: nothing should force sideways scrolling
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflows).toBe(false);
});
