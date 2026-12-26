import { test, expect } from "@playwright/test";
import { authenticateAsAdmin, authenticateAsExplorer, TEST_ADMIN_USER } from "./admin-fixtures";

test.describe("Admin Panel — RBAC & Server Verification Enforcement", () => {
  test("Redirects unauthenticated visitors away from /admin to sign-in", async ({ page }) => {
    await page.goto("/admin");
    await page.waitForURL(/\/(login|sign-in)/, { timeout: 10000 });
    expect(page.url()).toMatch(/\/(login|sign-in)/);
  });

  test("Redirects unauthorized non-admin explorers away from /admin", async ({ page }) => {
    await authenticateAsExplorer(page);
    await page.goto("/admin");
    await page.waitForURL(/\/(login|sign-in)/, { timeout: 10000 });
    expect(page.url()).toMatch(/\/(login|sign-in)/);
  });

  test("Rejects forged localStorage super_admin role when server denies admin sync", async ({ page }) => {
    await authenticateAsAdmin(page);
    await page.route("**/api/v1/user/sync", (route) =>
      route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ error: "Unauthorized" }),
      })
    );

    await page.goto("/admin");
    await page.waitForURL(/\/(login|sign-in)/, { timeout: 10000 });
    expect(page.url()).toMatch(/\/(login|sign-in)/);
  });

  test("Allows server-verified super_admin to access /admin and view Command Center header", async ({ page }) => {
    await authenticateAsAdmin(page);
    await page.route("**/api/v1/user/sync", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          exists: true,
          profileComplete: true,
          user: TEST_ADMIN_USER,
        }),
      })
    );

    await page.goto("/admin", { waitUntil: "domcontentloaded" });

    await expect(page.locator("text=EXPLORETN TRAVEL INTELLIGENCE CMS")).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=Geospatial Operations & Travel Intelligence Portal")).toBeVisible();
    await expect(page.locator("button:has-text('Refresh Telemetry')").first()).toBeVisible();
  });
});
