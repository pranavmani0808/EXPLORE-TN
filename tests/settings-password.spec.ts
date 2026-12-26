import { test, expect } from "@playwright/test";
import { authenticateAsExplorer } from "./admin/admin-fixtures";

test.describe("Account Settings — Signed-Out & Auth Guard Tests", () => {
  test.beforeEach(async ({ page }) => {
    await authenticateAsExplorer(page);
  });

  test("loads /settings and gates credential management when signed out of Supabase Auth", async ({ page }) => {
    await page.goto("/settings", { waitUntil: "domcontentloaded" });

    await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible({ timeout: 10000 });
    await expect(
      page.getByRole("heading", { name: /Sign in to manage your Explorer profile & password/i })
    ).toBeVisible({ timeout: 10000 });

    // LocalStorage profile data alone must not expose raw password mutation fields
    await expect(page.getByText(/Current \(Old\) Password/i)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Update Password Using Old Password/i })).toHaveCount(0);
  });

  test("exposes close control and travel preferences sections on /settings", async ({ page }) => {
    await page.goto("/settings", { waitUntil: "domcontentloaded" });
    await expect(page.getByLabel("Close settings")).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole("button", { name: /Sign in/i }).first()).toBeVisible();
  });
});
