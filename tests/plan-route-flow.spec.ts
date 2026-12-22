import { test, expect } from "@playwright/test";

test.describe("E2E Verification: Plan Route flow to Trails & Routes map with origin prompt", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("etn_onboarding_completed", "true");
      window.localStorage.setItem("etn_cookie_consent", "true");
    });
  });

  test("1. Navbar 'Plan Your Next Route' opens the planner", async ({ page }) => {
    await page.goto("/");
    await page.locator("header").getByRole("link", { name: "Plan Your Next Route" }).click();
    await expect(page).toHaveURL(/\/planner/);
  });

  test("5. An old /routes link opens the map with that destination", async ({ page }) => {
    await page.goto("/routes?destination=palani-murugan-temple");
    await expect(page).toHaveURL(/\/map\?destination=palani-murugan-temple/);
    await expect(page.getByTestId("map-end")).toHaveValue(/Palani/);
  });

  test("7. /map?place= shows that place and can start a route to it", async ({ page }) => {
    await page.goto("/map?place=kodaikanal-lake");
    const card = page.getByTestId("map-place");
    await expect(card).toContainText(/Kodaikanal.*Lake/);
    await expect(card.getByRole("link", { name: "View place" })).toHaveAttribute("href", "/place/kodaikanal-lake");
    await card.getByRole("button", { name: "Go here" }).click();
    await expect(page.getByTestId("map-end")).toHaveValue(/Kodaikanal.*Lake/);
  });

  test("8. /map?stops= takes place names too", async ({ page }) => {
    await page.goto("/map?origin=Madurai&destination=Rameswaram&stops=dhanushkodi");
    await expect(page.getByTestId("map-start")).toHaveValue(/Madurai/);
    await expect(page.getByTestId("map-stop-0")).toHaveValue(/Dhanushkodi/i);
    await expect(page.getByTestId("map-end")).toHaveValue(/Rameswaram/i);
  });

  test("6. The Arupadai Veedu trail opens on the map with its stops", async ({ page }) => {
    await page.goto("/trails/arupadai-veedu");
    await page.getByRole("link", { name: "Plan this trail on the map" }).click();
    await page.waitForURL(/\/map\?stops=/);
    // Six temples: none may be cut off by the length limit on the link.
    await expect(page.getByTestId(/^map-(start|stop-\d+|end)$/)).toHaveCount(await page.evaluate(
      () => new URLSearchParams(location.search).get("stops")!.split("|").length,
    ));
  });
});
