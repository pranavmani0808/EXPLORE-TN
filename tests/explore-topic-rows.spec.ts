import { expect, test } from "@playwright/test";

/** Twelve temples and twelve beaches around Madurai. */
const CATALOGUE = ["temple", "beach"].flatMap((dbCategory) =>
  Array.from({ length: 12 }, (_, i) => ({
    id: `${dbCategory}-${i}`,
    name: `Test ${dbCategory} ${i}`,
    category: "tourist-spots",
    dbCategory,
    categoryLabel: dbCategory,
    tagline: "",
    description: "A place used only by this test, with a description long enough to rank first.",
    latitude: 9.92 + i / 200,
    longitude: 78.12,
    image: "",
    address: "Madurai, Tamil Nadu",
    timings: "",
    highlights: [],
    district: "madurai",
  })),
);

test.beforeEach(({ page }) =>
  page.route("**/api/v1/catalogue", (route) => route.fulfill({ json: CATALOGUE })),
);

const phone = { width: 390, height: 844 };

test("On a phone, Explore shows each topic as its own swipe row", async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto("/places");
  const temples = page.getByRole("region", { name: "Temples", exact: true });
  const beaches = page.getByRole("region", { name: "Beaches", exact: true });
  await expect(temples).toBeVisible({ timeout: 30000 });

  const row = temples.getByRole("list");
  await expect(row.getByRole("listitem")).toHaveCount(10);
  expect(await row.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  // Topics sit below each other, and the page itself never moves sideways.
  expect((await temples.boundingBox())!.y).toBeLessThan((await beaches.boundingBox())!.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  // The card's buttons fit inside the card.
  const card = row.getByRole("listitem").first();
  const box = (await card.boundingBox())!;
  const add = (await card.getByRole("button", { name: /to plan/ }).boundingBox())!;
  expect(add.x + add.width).toBeLessThanOrEqual(box.x + box.width);

  await temples.getByRole("button", { name: "See all: Temples" }).click();
  await expect(page).toHaveURL(/interest=temples&worship=temples/);
  await expect(page.getByRole("heading", { name: /^Worship near/ })).toBeVisible();
});

test("On a phone, a town's topic opens in place and closes again", async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto("/places?q=Madurai");
  const temples = page.getByRole("region", { name: "Temples", exact: true });
  await expect(temples).toBeVisible({ timeout: 30000 });
  const row = temples.getByRole("list");
  const wide = () => row.evaluate((el) => el.scrollWidth > el.clientWidth);
  expect(await wide()).toBe(true);
  await temples.getByRole("button", { name: /^See all \d+: Temples$/ }).click();
  expect(await wide()).toBe(false);
  await temples.getByRole("button", { name: "Show fewer: Temples" }).click();
  expect(await wide()).toBe(true);
});

test("On a computer, Explore keeps the grid", async ({ page }) => {
  await page.goto("/places?q=Madurai");
  const temples = page.getByRole("region", { name: "Temples", exact: true });
  await expect(temples).toBeVisible({ timeout: 30000 });
  expect(await temples.getByRole("list").evaluate((el) => getComputedStyle(el).display)).toBe(
    "grid",
  );
  await expect(temples.getByRole("button", { name: /^See all/ })).toBeHidden();
});

test("On a phone, the home page picks a town above its places and swipes its lists", async ({
  page,
}) => {
  await page.setViewportSize(phone);
  await page.goto("/");
  const towns = page.getByRole("group", { name: "Towns (tap to switch)" });
  const heading = page.getByRole("heading", { name: /^Places to visit in/ });
  await expect(towns).toBeVisible({ timeout: 30000 });
  expect((await towns.boundingBox())!.y).toBeLessThan((await heading.boundingBox())!.y);
  await expect(async () => {
    await towns.getByRole("button", { name: "Madurai" }).click();
    await expect(heading).toHaveText("Places to visit in Madurai", { timeout: 1000 });
  }).toPass({ timeout: 15000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("The home page's six attractions sit below the picture and switch it", async ({ page }) => {
  await page.goto("/");
  const pick = page.getByRole("button", { name: "Select Hogenakkal Falls" });
  await expect(async () => {
    await pick.click();
    await expect(page.getByRole("heading", { name: "Hogenakkal Falls" })).toBeVisible({
      timeout: 1500,
    });
  }).toPass({ timeout: 25000 });
  const title = (await page.getByRole("heading", { name: "Hogenakkal Falls" }).boundingBox())!;
  expect((await pick.boundingBox())!.y).toBeGreaterThan(title.y + title.height);
});
