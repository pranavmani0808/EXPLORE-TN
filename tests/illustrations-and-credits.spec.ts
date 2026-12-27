import { test, expect } from "@playwright/test";

const MOCK_CATALOGUE = [
  {
    id: "kurungaleeswarar-temple",
    name: "Kurungaleeswarar Temple",
    category: "temples",
    dbCategory: "temple",
    categoryLabel: "Temple",
    tagline: "Hindu temple in Chennai, Tamil Nadu.",
    description: "Hindu temple in Chennai, Tamil Nadu.",
    latitude: 13.0731,
    longitude: 80.1974,
    image: "",
    address: "Chennai, Tamil Nadu",
    timings: "",
    highlights: [],
    district: "chennai",
  },
  {
    id: "kabilar-kundru",
    name: "Kabilar Kundru",
    category: "temples",
    dbCategory: "heritage",
    categoryLabel: "Heritage",
    tagline: "Isolated rocky outcrop in the middle of the Thenpennai River.",
    description:
      "Kabilar Kundru (Kabilar Rock) is an isolated rocky outcrop in the middle of the Thenpennai (Ponnaiyar) River near Tirukoilur in Kallakurichi district.",
    latitude: 11.97273,
    longitude: 79.211082,
    image:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fc/Kabilar_rock.JPG/960px-Kabilar_rock.JPG",
    address: "Thenpennai River, near Tirukoilur, Kallakurichi district, Tamil Nadu",
    timings: "",
    highlights: [],
    district: "kallakurichi",
    howToReach:
      "Located in the middle of the Thenpennai River beside Veerateeswarar Temple, about 2 km from Tirukoilur bus stand in Kallakurichi district.",
    factsSourceUrl:
      "https://ta.wikipedia.org/wiki/%E0%AE%95%E0%AE%AA%E0%AE%BF%E0%AE%B2%E0%AE%B0%E0%AF%8D_%E0%AE%95%E0%AF%81%E0%AE%A9%E0%AF%8D%E0%AE%B1%E0%AF%81",
    photoCredit: {
      author: "Nandhini csekar",
      license: "CC BY-SA 3.0",
      source: "https://commons.wikimedia.org/wiki/File:Kabilar_rock.JPG",
    },
  },
];

test.describe("Category illustrations, added places, and Commons photo credits", () => {
  test("missing-photo place renders copyright-free category illustration and label", async ({
    page,
  }) => {
    await page.route("**/api/v1/catalogue", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_CATALOGUE),
      });
    });

    await page.goto("/places?q=Kurungaleeswarar", { waitUntil: "domcontentloaded" });
    const link = page.locator('a[href="/place/kurungaleeswarar-temple"]').first();
    await expect(link).toBeVisible({ timeout: 15000 });
    await link.click();

    await expect(page.getByText("Category illustration · No verified photo yet")).toBeVisible({
      timeout: 15000,
    });
    const img = page.locator('figure img[src="/illustrations/temple.webp"]');
    await expect(img).toBeVisible();
    await expect
      .poll(() =>
        img.evaluate((el) => el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0),
      )
      .toBe(true);
  });

  test("photo credits page excludes AI illustrations stored in place-illustrations bucket", async ({
    page,
  }) => {
    await page.route("**/api/v1/catalogue", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            id: "ai-test-temple",
            name: "AI Test Temple",
            category: "temples",
            categoryLabel: "Temple",
            tagline: "Test",
            description: "Test",
            latitude: 13.0,
            longitude: 80.2,
            image:
              "https://ajxnljrhueiiuwavbrra.supabase.co/storage/v1/object/public/place-illustrations/ai-test-temple.webp",
            address: "Chennai",
            timings: "",
            highlights: [],
            district: "chennai",
            photoCredit: {
              author: "Should Not Appear",
              license: "AI",
              source: "",
            },
          },
        ]),
      });
    });
    await page.goto("/legal/photo-credits", { waitUntil: "domcontentloaded" });
    await expect(page.locator("main")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("AI Test Temple")).toHaveCount(0);
  });

  test("newly added place from public.places shows Commons photo credit and how-to-reach", async ({
    page,
  }) => {
    await page.route("**/api/v1/catalogue", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_CATALOGUE),
      });
    });

    await page.goto("/places?q=Kabilar", { waitUntil: "domcontentloaded" });
    const link = page.locator('a[href="/place/kabilar-kundru"]').first();
    await expect(link).toBeVisible({ timeout: 15000 });
    await link.click();

    await expect(page.getByRole("heading", { level: 1 })).toContainText("Kabilar Kundru", {
      timeout: 15000,
    });
    await expect(page.locator("figcaption")).toContainText("Nandhini csekar");
    await expect(page.locator("figcaption")).toContainText("CC BY-SA 3.0");
    await expect(page.getByText("How to reach")).toBeVisible();
    await expect(page.getByText(/Thenpennai River/i).first()).toBeVisible();
  });

  test("photo credits page normalizes Wikimedia URLs without thumb.wikimedia.org", async ({
    page,
  }) => {
    await page.goto("/legal/photo-credits", { waitUntil: "domcontentloaded" });
    await expect(page.locator("main")).toBeVisible({ timeout: 15000 });
    const badThumbCount = await page.locator('img[src*="thumb.wikimedia.org"]').count();
    expect(badThumbCount).toBe(0);
  });
});
