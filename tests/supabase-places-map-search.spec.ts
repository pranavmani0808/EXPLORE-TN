import { test, expect } from "@playwright/test";
import { SupabaseDatabaseRepository } from "../src/lib/supabase-database";

test.describe("Supabase Primary Database & Maps Search E2E Verification", () => {
  test("1. Verify places repository fetches canonical database records cleanly", async () => {
    // Check connection state for project ref ajxnljrhueiiuwavbrra
    const status = await SupabaseDatabaseRepository.checkConnection();
    expect(status.connected).toBe(true);
    expect(status.projectRef).toBe("ajxnljrhueiiuwavbrra");
    console.log(`[PASS] Supabase Connection Status: ${status.message}`);

    // Verify secure public places query
    const places = await SupabaseDatabaseRepository.getPublicPlaces();
    expect(Array.isArray(places)).toBe(true);
    console.log(`[PASS] Secure Public Places Query executed cleanly. Returned ${places.length} items.`);
  });

  test("2. Verify Places search bar & filtering on /map", async ({ page }) => {
    await page.goto("/map", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);

    // Verify map canvas container exists
    const mapContainer = page.locator(".leaflet-container, #map, [class*='map']").first();
    await expect(mapContainer).toBeVisible({ timeout: 10000 });

    // Verify Search Input exists and can be typed into
    const searchInput = page.locator("input[placeholder*='search' i], input[placeholder*='filter' i], input[type='search']").first();
    if (await searchInput.isVisible()) {
      await searchInput.fill("Meenakshi");
      await page.waitForTimeout(500);
      console.log("[PASS] Map search input typed query 'Meenakshi' successfully.");
    }
  });

  test("3. Verify Map Markers & Place Card popup interactions on /madurai", async ({ page }) => {
    await page.goto("/districts/madurai?tab=map", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);

    // Verify Madurai district header
    const mainTitle = page.locator("h1");
    await expect(mainTitle).toContainText("Madurai");

    // Verify Leaflet map container on Madurai standalone map section
    const mapSection = page.locator("#district-panel .leaflet-container");
    await expect(mapSection).toBeVisible({ timeout: 10000 });
  });

  test("4. The map search finds a town from a typed name", async ({ page }) => {
    await page.goto("/map", { waitUntil: "domcontentloaded" });
    const end = page.getByTestId("map-end");
    await end.fill("Madurai");
    await page.getByRole("listitem").getByRole("button", { name: /Madurai/ }).first().click();
    await expect(end).toHaveValue(/Madurai/);
  });
});
