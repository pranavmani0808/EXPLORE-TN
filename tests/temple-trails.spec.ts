import { expect, test } from "@playwright/test";

test("the trails page leads to a temple plan that can be changed to bus and train", async ({ page }) => {
  await page.goto("/trails");
  await page.getByRole("link", { name: /Pancha Bhoota/ }).click();
  await expect(page).toHaveURL(/\/trails\/pancha-bhoota/);
  const plan = page.getByRole("region", { name: "Your temple days" });
  await expect(plan.getByText(/^Day 1, /)).toBeVisible({ timeout: 20_000 });
  await plan.getByRole("button", { name: "Bus or train" }).click();
  await expect(plan.getByText(/rough allowance, not a timetable/)).toBeVisible();
  await expect(plan.getByRole("link", { name: "Bus and train times" }).first()).toHaveAttribute(
    "href",
    /travelmode=transit/,
  );
});

test("a place page says how to get there by public transport", async ({ page }) => {
  await page.goto("/place/meenakshi-amman-temple");
  const travel = page.locator("#getting-there");
  await expect(travel.getByText(/Madurai Junction \(MDU\)/)).toBeVisible();
  await expect(travel.getByRole("link", { name: "See stays on the map" })).toBeVisible();
});
