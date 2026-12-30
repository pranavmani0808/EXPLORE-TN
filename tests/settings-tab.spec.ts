import { expect, test } from "@playwright/test";

test("Settings opens on the tab in the address without a hydration error", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" && /hydrat/i.test(msg.text())) errors.push(msg.text());
  });
  await page.goto("/settings?tab=language_region", { waitUntil: "load" });
  await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});
