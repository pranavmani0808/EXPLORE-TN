import { test, expect } from "@playwright/test";

test.describe("E2E Verification: Plan Route flow to Trails & Routes map with origin prompt", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("etn_onboarding_completed", "true");
      window.localStorage.setItem("etn_cookie_consent", "true");
    });
  });

  test("1. Navbar 'Plan trip' opens the planner", async ({ page }) => {
    await page.goto("/");
    await page.locator("header").getByRole("link", { name: "Plan trip" }).click();
    await expect(page).toHaveURL(/\/planner/);
  });

  test("5. Direct navigation to /routes?destination=palani-murugan-temple immediately opens origin prompt", async ({ page }) => {
    await page.goto("/routes?destination=palani-murugan-temple");
    await page.waitForLoadState("networkidle");

    // Check prompt card
    const promptTitle = page.getByText("Where are you starting your trip from?");
    await expect(promptTitle).toBeVisible();

    // Destination badge in prompt header
    await expect(page.locator("body")).toContainText("Palani Murugan Temple");

    // Type in origin search input
    const originInput = page.getByPlaceholder("Type starting city, district or POI...");
    await originInput.fill("Madurai");

    // Click Madurai from live suggestions
    const maduraiOption = page.locator('div:has-text("Madurai") >> text="+ Set Origin"').first();
    await expect(maduraiOption).toBeVisible();
    await maduraiOption.click();

    // Prompt closes, route is calculated
    await expect(promptTitle).not.toBeVisible();

    // Capture screenshot
    await page.screenshot({ path: "tests/routes-direct-destination-madurai.png" });
  });

  test("6. Trails Arupadai Veedu CTA navigates to /routes with destination", async ({ page }) => {
    await page.goto("/trails/arupadai-veedu");
    await page.waitForLoadState("networkidle");

    // Hero CTA button says "Plan Route on Map"
    const heroBtn = page.getByRole("button", { name: "Plan Route on Map" }).first();
    await expect(heroBtn).toBeVisible();
    await heroBtn.click();

    await page.waitForURL(/\/routes\?destination=/);
    expect(page.url()).toContain("/routes?destination=");

    // Origin prompt is visible
    const promptTitle = page.getByText("Where are you starting your trip from?");
    await expect(promptTitle).toBeVisible();
  });
});
