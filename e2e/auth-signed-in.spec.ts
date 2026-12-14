import { expect, test } from "@playwright/test";
import { getTestAuth, hasTestDatabase } from "./support/test-auth";

test.skip(!hasTestDatabase, "needs a real database: set E2E_DATABASE=1 (see e2e/support/test-auth.ts)");

test("a signed-in user reaches their pages and can sign out", async ({ page, context }) => {
  const auth = await getTestAuth();
  const user = await auth.saveUser(auth.createUser({ email: `e2e-${Date.now()}@example.com`, name: "E2E" }));

  try {
    await context.addCookies(await auth.getCookies({ userId: user.id, domain: "localhost" }));

    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Hi, E2E" })).toBeVisible();

    // Signed in, /login sends you on instead of showing the form.
    await page.goto("/login?next=/settings/security");
    await expect(page).toHaveURL("/settings/security");
    await expect(page.getByRole("heading", { name: "Security" })).toBeVisible();
    await expect(page.getByText(user.email)).toBeVisible();

    await page.goto("/");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL("/login");
    await page.goto("/");
    await expect(page).toHaveURL("/login");
  } finally {
    await auth.deleteUser(user.id);
  }
});
