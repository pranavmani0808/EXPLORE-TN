import { test, expect } from "@playwright/test";

test.describe("Madurai District Explorer & Dedicated Map Page", () => {
  test("1. Verify /madurai page loads cleanly with standalone Madurai district map", async ({
    page,
  }) => {
    await page.goto("/madurai", { waitUntil: "load" });
    await page.waitForTimeout(500);

    // Title verification
    await expect(page).toHaveTitle(/Places to visit in Madurai/i);

    // Verify main header
    const heading = page.locator("h1");
    await expect(heading).toContainText("Madurai");

    await page
      .getByRole("navigation", { name: "On this page" })
      .getByRole("link", { name: "Map" })
      .click();
    const mapSection = page.locator("#district-panel");
    await expect(mapSection).toBeVisible();

    // Verify Leaflet tiles container inside map section
    const leafletMap = mapSection.locator(".leaflet-container");
    await expect(leafletMap).toBeVisible();

    console.log("[PASS] /madurai page and standalone Leaflet district map loaded cleanly.");
  });

  test("4. Verify dynamic district route /districts/madurai", async ({ page }) => {
    await page.goto("/districts/madurai", { waitUntil: "load" });
    await page.waitForTimeout(500);

    // Header title verification
    const heading = page.locator("h1");
    await expect(heading).toContainText("Madurai");

    console.log("[PASS] Dynamic district route /districts/madurai verified.");
  });

  test("5. The district page has history, facts, map, season and festivals", async ({ page }) => {
    await page.goto("/districts/madurai", { waitUntil: "load" });
    for (const name of [
      "About Madurai",
      "Places",
      "At a glance",
      "Madurai district map",
      "Plan your Madurai trip",
      "Season",
      "Festivals",
    ])
      await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 3, name: "History", exact: true })).toBeVisible();
    await expect(page.getByText("3,710 sq km")).toBeVisible();
    await expect(page.locator("#festivals")).toContainText("Chithirai");
    await expect(page.locator("#map .leaflet-overlay-pane path")).toHaveCount(2);
    // The page menu stays on screen while scrolling.
    await page.locator("#festivals").scrollIntoViewIfNeeded();
    await expect(page.getByRole("navigation", { name: "On this page" })).toBeInViewport();
  });

  test("6. Destinations: pick a district, and photos open one at a time", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    const dialog = page.getByRole("dialog");
    await expect(async () => {
      if (!(await dialog.isVisible())) {
        await page.getByRole("button", { name: "Destinations" }).first().click();
      }
      await expect(dialog).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 20000 });
    const row = dialog.getByRole("region", { name: "Worship" });
    const second = row.getByRole("listitem").nth(1);
    const closed = (await second.boundingBox())!.width;
    await second.hover();
    await expect.poll(async () => (await second.boundingBox())!.width).toBeGreaterThan(closed * 3);
    await expect(row.getByRole("link", { name: /^View place/ })).toHaveCount(1);
    await dialog.getByRole("button", { name: "By district" }).click();
    await dialog.getByRole("searchbox", { name: "Search districts" }).fill("chen");
    await dialog.getByRole("link", { name: "Chennai" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Chennai" })).toBeVisible();
    await expect(dialog).toBeHidden();
  });

  test("7. Home: only the section in the middle of the screen is sharp", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    const heading = page.getByRole("heading", { name: "Explore by interest" });
    const filter = (i: number) =>
      page
        .locator(".gsap-pop")
        .nth(i)
        .evaluate((e) => getComputedStyle(e).filter);
    await expect(async () => {
      await heading.evaluate((h) => h.scrollIntoView({ block: "center" }));
      expect(await filter(2)).toBe("none");
      expect(await filter(1)).toContain("blur");
      expect(await filter(3)).toContain("blur");
    }).toPass({ timeout: 20000 });
  });
});
