import { test, expect } from "@playwright/test";

test.describe("Madurai District Explorer & Dedicated Map Page", () => {
  test("1. Verify /madurai page loads cleanly with standalone Madurai district map", async ({ page }) => {
    await page.goto("/madurai", { waitUntil: "networkidle" });
    await page.waitForTimeout(500);

    // Title verification
    await expect(page).toHaveTitle(/Madurai District/i);

    // Verify main header
    const heading = page.locator("h1");
    await expect(heading).toContainText("Madurai");

    // The map has its own tab
    await page.getByRole("tab", { name: "Map" }).click();
    const mapSection = page.locator("#district-panel");
    await expect(mapSection).toBeVisible();

    // Verify Leaflet tiles container inside map section
    const leafletMap = mapSection.locator(".leaflet-container");
    await expect(leafletMap).toBeVisible();

    console.log("[PASS] /madurai page and standalone Leaflet district map loaded cleanly.");
  });

  test("4. Verify dynamic district route /districts/madurai", async ({ page }) => {
    await page.goto("/districts/madurai", { waitUntil: "networkidle" });
    await page.waitForTimeout(500);

    // Header title verification
    const heading = page.locator("h1");
    await expect(heading).toContainText("Madurai");

    console.log("[PASS] Dynamic district route /districts/madurai verified.");
  });
});
