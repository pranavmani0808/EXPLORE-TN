import { test, expect } from "@playwright/test";

test.describe("ExploreTN Authentication & Account Lifecycle Checklist", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("etn_onboarding_completed", "true");
      localStorage.setItem("etn_cookie_consent", "true");
    });
  });

  test("1. /login redirects legacy links to Supabase Auth /sign-in", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.waitForURL(/\/sign-in/, { timeout: 10000 });
    expect(page.url()).toContain("/sign-in");
    await expect(page.getByRole("heading", { level: 1, name: /Sign in to ExploreTN/i })).toBeVisible();
    await expect(page.locator("body")).not.toContainText("System Signal Interrupted (500)");
  });

  test("2. /sign-up renders Supabase Auth registration page cleanly", async ({ page }) => {
    const res = await page.goto("/sign-up", { waitUntil: "domcontentloaded" });
    expect(res?.status()).toBeLessThan(400);
    await expect(page.getByRole("heading", { level: 1, name: /Create your ExploreTN account/i })).toBeVisible();
    await expect(page.locator("body")).not.toContainText("System Signal Interrupted (500)");
  });

  test("3. Signed-out /settings protects account & password controls behind sign-in", async ({ page }) => {
    await page.goto("/settings", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole("heading", { name: /Sign in to manage your Explorer profile & password/i })).toBeVisible();
    await expect(page.getByText(/Current \(Old\) Password/i)).toHaveCount(0);
  });

  test("4. Signed-out /profile protects passport data behind sign-in", async ({ page }) => {
    await page.goto("/profile", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1, name: /Sign in to view your Explorer Passport/i })).toBeVisible({
      timeout: 10000,
    });
  });

  test("5. Admin API endpoints reject unauthenticated requests with 401", async ({ page }) => {
    const securityRes = await page.request.get("/api/v1/security/status");
    expect(securityRes.status()).toBe(401);

    const auditRes = await page.request.get("/api/v1/places/audit/data-quality");
    expect(auditRes.status()).toBe(401);
  });

  test("6. Forged localStorage role cannot unlock /ops or /admin without Supabase session", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "etn_auth_user",
        JSON.stringify({
          id: "spoof-user",
          name: "Spoofed Admin",
          email: "spoof@example.com",
          avatar: "SA",
          role: "super_admin",
          status: "active",
          rank: "Fake",
          districtCount: 38,
        })
      );
    });

    await page.goto("/ops", { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/403 Access Denied/i)).toBeVisible({ timeout: 10000 });

    await page.goto("/admin", { waitUntil: "domcontentloaded" });
    await page.waitForURL(/\/(login|sign-in)/, { timeout: 10000 });
  });

  test("7. /auth/callback blocks external next URLs and handles auth error state cleanly", async ({
    page,
  }) => {
    await page.goto("/auth/callback?next=//evil.example.com", { waitUntil: "domcontentloaded" });
    await page.waitForURL(/^https?:\/\/[^/]+\/$/, { timeout: 10000 });
    expect(page.url()).not.toContain("evil.example.com");

    await page.goto("/auth/callback?error_description=Access%20denied", {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByRole("heading", { name: /Sign-in link failed/i })).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByRole("link", { name: /Back to Sign In/i })).toHaveAttribute(
      "href",
      "/sign-in",
    );
  });

  test("8. BeenHere check-in on place pages prompts Supabase Auth modal when signed out", async ({
    page,
  }) => {
    await page.goto("/place/meenakshi-temple", { waitUntil: "load" });
    const beenHereBtn = page.getByRole("button", { name: /I have been here/i });
    const authDialog = page.getByRole("dialog", { name: /ExploreTN Authentication/i });
    await expect(beenHereBtn).toBeVisible({ timeout: 10000 });
    await expect(async () => {
      await beenHereBtn.click();
      await expect(authDialog).toBeVisible({ timeout: 1500 });
    }).toPass({ timeout: 10000 });
    await expect(authDialog.getByText(/Sign in to log your visit/i)).toBeVisible({ timeout: 10000 });
  });
});
