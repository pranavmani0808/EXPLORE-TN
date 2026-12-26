import { expect, test } from "@playwright/test";

test.describe("User Audit Remediations", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("etn_onboarding_completed", "true");
      localStorage.setItem("etn_cookie_consent", "true");
      localStorage.setItem(
        "explorertn_cookie_preferences",
        JSON.stringify({ essential: true, analytics: true, marketing: false, preferences: true })
      );
    });
  });

  test("1. /ops rejects forged localStorage super_admin role (server-verified RBAC)", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "etn_auth_user",
        JSON.stringify({
          id: "spoofed-001",
          name: "Spoofed User",
          email: "spoof@example.com",
          avatar: "SU",
          role: "super_admin",
          status: "active",
          rank: "Fake",
          districtCount: 38,
        })
      );
    });

    await page.goto("/ops", { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/403 Access Denied/i)).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole("heading", { name: /Operations Center Restricted/i })).toBeVisible();
    await expect(page.getByText("Executive Dashboard")).toHaveCount(0);
  });

  test("2. Saving a place on /place/meenakshi-temple persists to /saved with canonical slug link", async ({
    page,
  }) => {
    await page.goto("/place/meenakshi-temple", { waitUntil: "load" });
    await page.waitForTimeout(500);

    const saveBtn = page.getByRole("button", { name: /^Save$/i }).first();
    const savedBtn = page.getByRole("button", { name: /^Saved$/i }).first();
    await expect(saveBtn).toBeVisible({ timeout: 10000 });
    await expect(async () => {
      if (await saveBtn.isVisible()) await saveBtn.click();
      await expect(savedBtn).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10000 });

    await page.goto("/saved", { waitUntil: "load" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const detailLink = page.locator('a[href="/place/meenakshi-amman-temple"]').first();
    await expect(detailLink).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole("button", { name: /Saved Places 1/i })).toBeVisible();
  });

  test("3. Signed-out /settings hides credential forms, shows sign-in CTA, and has an h1", async ({
    page,
  }) => {
    await page.goto("/settings", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible({
      timeout: 10000,
    });
    await expect(
      page.getByRole("heading", { name: /Sign in to manage your Explorer profile & password/i })
    ).toBeVisible();
    await expect(page.getByText(/Current \(Old\) Password/i)).toHaveCount(0);
    await expect(page.getByLabel("Close settings")).toBeVisible();
  });

  test("4. Signed-out /profile renders semantic h1", async ({ page }) => {
    await page.goto("/profile", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", { level: 1, name: /Sign in to view your Explorer Passport/i })
    ).toBeVisible({ timeout: 10000 });
  });

  test("5. /legal/photo-credits emits zero React duplicate-key console errors", async ({ page }) => {
    const dupErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" && msg.text().includes("same key")) {
        dupErrors.push(msg.text());
      }
    });

    await page.goto("/legal/photo-credits", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1, name: "Photo credits" })).toBeVisible({
      timeout: 10000,
    });
    await page.waitForTimeout(800);
    expect(dupErrors).toEqual([]);
  });
});
