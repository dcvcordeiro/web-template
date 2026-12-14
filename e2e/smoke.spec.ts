import { expect, test } from "@playwright/test";

test("home page loads on a phone-sized screen", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // Mobile-first check: nothing should force sideways scrolling
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflows).toBe(false);
});
