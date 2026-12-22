import { expect, test } from "@playwright/test";

test("A town page shows its history, map, seven day weather, e-pass and network", async ({
  page,
}) => {
  await page.route(/api\.open-meteo\.com\/v1\/forecast/, (route) => {
    const days = Array.from({ length: 7 }, (_, i) => `2026-12-${23 + i}`);
    return route.fulfill({
      json: {
        current: {
          time: "2026-12-23T15:15",
          temperature_2m: 14,
          apparent_temperature: 12,
          relative_humidity_2m: 60,
          weather_code: 3,
          wind_speed_10m: 4,
        },
        daily: {
          time: days,
          weather_code: days.map(() => 3),
          temperature_2m_max: days.map(() => 20),
          temperature_2m_min: days.map(() => 11),
          precipitation_probability_max: days.map(() => 10),
        },
      },
    });
  });
  await page.goto("/places?q=Ooty");
  const about = page.getByRole("region", { name: "About Ooty" });
  await expect(about.getByRole("heading", { name: "History of Ooty" })).toBeVisible({
    timeout: 30000,
  });
  await expect(about.getByText("14°C")).toBeVisible();
  await expect(about.locator("[aria-live] li")).toHaveCount(7);
  await expect(about.locator(".map-pin").first()).toBeVisible();
  await expect(about.getByRole("link", { name: "Get the e-pass" })).toBeVisible();
  await expect(about.getByRole("link", { name: "BSNL" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Waterfalls", exact: true })).toBeVisible();
});

test("A town with no e-pass rule says so, and a town outside Tamil Nadu still has weather", async ({
  page,
}) => {
  await page.goto("/places?q=Kanyakumari");
  await expect(page.getByText(/We found no e-pass rule for Kanyakumari/)).toBeVisible({
    timeout: 30000,
  });
  await page.goto("/places?q=Munnar");
  const about = page.getByRole("region", { name: "About Munnar" });
  await expect(about.getByRole("heading", { name: "Weather" })).toBeVisible({ timeout: 30000 });
  await expect(about.getByRole("heading", { name: /History/ })).toHaveCount(0);
});

test("SIM reports show as counts, ask for sign-in, and hide when they cannot be loaded", async ({
  page,
}) => {
  let ready = true;
  await page.route(/\/rpc\/network_summary/, (route) =>
    ready
      ? route.fulfill({
          json: [{ operator: "jio", good: 3, weak: 1, none: 0, latest: "2026-12-20T10:00:00Z" }],
        })
      : route.fulfill({ status: 404, json: { message: "no function" } }),
  );
  await page.goto("/places?q=Ooty");
  await expect(page.getByText("Good: 3 · Weak: 1")).toBeVisible({ timeout: 30000 });
  await page.getByRole("button", { name: "I was there: report my SIM" }).click();
  await expect(page.getByText("Which SIM did you use?")).toHaveCount(0);
  ready = false;
  await page.goto("/places?q=Ooty");
  await expect(page.getByRole("heading", { name: "Mobile network" })).toBeVisible({
    timeout: 30000,
  });
  await expect(page.getByText("What visitors say")).toHaveCount(0);
});
