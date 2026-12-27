import { test, expect } from "@playwright/test";

test.describe("Category illustrations, added places, and Commons photo credits", () => {
  test("missing-photo place renders copyright-free category illustration and label", async ({
    page,
  }) => {
    await page.goto("/place/kurungaleeswarar-temple", { waitUntil: "domcontentloaded" });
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
    await page.goto("/place/kabilar-kundru", { waitUntil: "domcontentloaded" });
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
