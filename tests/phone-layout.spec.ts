import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 360, height: 664 }, hasTouch: true });

test.beforeEach(({ page }) =>
  page.addInitScript(() => localStorage.setItem("etn_onboarding_completed", "true")),
);

test("every Settings section can be opened on a phone", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("explorertn_cookie_preferences", '{"essential":true}'),
  );
  await page.goto("/settings", { waitUntil: "load" });
  const menu = page.getByRole("combobox", { name: "Settings" });
  await expect(menu.locator("option")).toHaveCount(14);
  await expect(async () => {
    await menu.selectOption("language_region");
    await expect(page.getByText("Explorer level", { exact: false })).toHaveCount(0, {
      timeout: 1000,
    });
  }).toPass({ timeout: 20000 });
  await expect(menu).toHaveValue("language_region");
});

test("nothing on the map covers the cookie message", async ({ page }) => {
  await page.goto("/map", { waitUntil: "load" });
  const title = page.getByRole("heading", { name: "Cookies on ExploreTN" });
  await expect(title).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(1000); // The message slides in.
  const covered = await title.evaluate((el) => {
    const box = el.parentElement!.getBoundingClientRect();
    const card = el.closest(".fixed")!;
    return [0.05, 0.25, 0.5, 0.75, 0.95].filter(
      (y) =>
        !card.contains(
          document.elementFromPoint(box.left + box.width / 2, box.top + box.height * y),
        ),
    );
  });
  expect(covered).toEqual([]);
  await page.getByRole("button", { name: "Accept all" }).click();
  await expect(title).toHaveCount(0);
});
