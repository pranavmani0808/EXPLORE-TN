import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("etn_onboarding_completed", "true");
    localStorage.setItem("etn_cookie_consent", "true");
  });
});

test("Map Explorer: add two places and see the road between them", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  await page.locator("header").getByRole("link", { name: "Map Explorer" }).click();
  await expect(page).toHaveURL(/\/explore/);
  const add = page.getByRole("button", { name: /^Add .* to the map$/ });
  await expect(add).toHaveCount(6);
  const trip = page.locator("#your-trip");
  await expect(async () => {
    if (!(await trip.isVisible())) await add.nth(0).click();
    await expect(trip).toContainText("Add a second place", { timeout: 2000 });
  }).toPass({ timeout: 15000 });
  await add.nth(1).click();
  await expect(trip).toContainText(/Whole trip: [\d,]+ km|Road distance not available/, {
    timeout: 15000,
  });
  // The trip is in the address, so it survives a reload.
  await page.reload();
  await expect(trip.locator("li")).toHaveCount(2);
  await trip.getByRole("link", { name: "Plan route" }).click();
  await expect(page).toHaveURL(/\/map\?stops=/);
});

test("Map Explorer: the themes, filters and old links work", async ({ page }) => {
  await page.goto("/explore?category=waterfall", { waitUntil: "load" });
  await expect(page.locator("#theme-title")).toHaveText("Waterfalls");
  const status = page.locator("section[aria-labelledby=theme-title] [role=status]");
  await expect(status).toHaveText(/^\d+ places$/, { timeout: 15000 });
  const all = parseInt((await status.textContent())!);
  await page.getByLabel("District").selectOption("Tenkasi");
  await expect.poll(async () => parseInt((await status.textContent())!)).toBeLessThan(all);
  await page.getByLabel("Search in this theme").fill("zzzz");
  await expect(page.getByText("No place matches.")).toBeVisible();
});

test("Destinations opens the full-screen window with every place", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  const dialog = page.getByRole("dialog", { name: /Explore places and famous spots/ });
  await expect(async () => {
    if (!(await dialog.isVisible())) {
      await page.getByRole("button", { name: "Destinations" }).first().click();
    }
    await expect(dialog.getByRole("region", { name: "Worship" })).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 20000 });
  await dialog.getByLabel("Place or district").fill("Ekambareswarar");
  await dialog
    .getByRole("link", { name: /^Plan a route to Ekambareswarar/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/map\?place=/);
  await expect(dialog).toBeHidden();
});

test("Trail map: tapping a stop selects it, Whole trail resets", async ({ page }) => {
  await page.goto("/trails/arupadai-veedu", { waitUntil: "load" });
  const stops = page.locator("section[aria-labelledby=trail-map] li button");
  await expect(stops).toHaveCount(6);
  await expect(page.locator(".leaflet-container").first()).toBeVisible();
  await stops.nth(2).click();
  await expect(stops.nth(2)).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Whole trail" }).click();
  await expect(stops.nth(2)).toHaveAttribute("aria-pressed", "false");
});

test("Route through all 6 places: the map shows only those stops and the road", async ({
  page,
}) => {
  await page.goto("/explore?category=arupadai", { waitUntil: "load" });
  await page.getByRole("link", { name: "Route through all 6 places" }).click();
  await expect(page).toHaveURL(/\/map\?stops=/);
  const pins = page.locator(".leaflet-marker-pane .leaflet-marker-icon");
  await expect(pins).toHaveText(["1", "2", "3", "4", "5", "6"]);
  await expect(page.locator("path.leaflet-interactive")).toHaveCount(2, { timeout: 30000 });
  await expect(page.locator(".map-pin")).toHaveCount(0);
});

test("The map shows famous places from afar and more when you zoom in", async ({ page }) => {
  await page.goto("/map", { waitUntil: "load" });
  const pins = page.locator(".map-pin");
  await expect(pins.first()).toBeVisible({ timeout: 20000 });
  expect(await pins.count()).toBeLessThanOrEqual(40);
  await expect(page.locator(".map-pin-more")).toHaveCount(0);
  await page.locator('.map-pin[aria-label^="Arulmigu Meenakshi"]').click();
  await expect(page.getByTestId("map-place")).toContainText("Meenakshi");
  await page.getByRole("button", { name: "Zoom in" }).click();
  const group = page.locator(".map-pin:has(.map-pin-more)");
  await expect(group.first()).toBeVisible();
  await page
    .getByRole("group", { name: "Show on the map" })
    .getByRole("button", { name: "Beaches" })
    .click();
  await expect(page.locator('.map-pin img:not([src*="beaches"])')).toHaveCount(0);
});

test("On a phone the route is not covered by the list of stops", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/map?origin=Madurai&destination=Rameswaram", { waitUntil: "load" });
  const toggle = page.getByRole("button", { name: "Show stops" });
  await expect(toggle).toBeVisible({ timeout: 30000 });
  await expect(page.getByTestId("map-start")).toBeHidden();
  await toggle.click();
  await expect(page.getByTestId("map-start")).toHaveValue(/Madurai/);
});
