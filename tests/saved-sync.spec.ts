import { expect, test, type Page } from "@playwright/test";

// Two browsers signed in to one account, with Clerk and the Supabase tables faked.
const USER = "user_sync_test";
type Row = { place_key: string; item: unknown };

async function signedInBrowser(page: Page, rows: Map<string, Row>) {
  await page.addInitScript((id) => {
    localStorage.setItem("etn_onboarding_completed", "true");
    localStorage.setItem("etn_cookie_consent", "true");
    localStorage.setItem(
      "explorertn_cookie_preferences",
      JSON.stringify({ essential: true, analytics: true, marketing: false, preferences: true }),
    );
    localStorage.setItem(
      "etn_auth_user",
      JSON.stringify({ id, name: "Sync", email: "sync@example.com", role: "explorer" }),
    );
    Object.defineProperty(window, "Clerk", {
      get: () => ({ user: { id }, session: { getToken: async () => "test-token" } }),
      set: () => {},
    });
  }, USER);
  await page.route(/clerk/, (route) =>
    new URL(route.request().url()).hostname === "localhost" ||
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.fallback()
      : route.abort(),
  );
  await page.route(/\/rest\/v1\/saved_trips/, (route) => route.fulfill({ json: [] }));
  await page.route(/\/rest\/v1\/saved_places/, async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") {
      return route.fulfill({
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "*",
          "access-control-allow-methods": "*",
        },
      });
    }
    expect(req.headers()["authorization"]).toBe("Bearer test-token");
    const url = new URL(req.url());
    if (req.method() === "POST") {
      expect(url.searchParams.get("on_conflict")).toBe("user_id,place_key");
      for (const row of req.postDataJSON()) {
        expect(row.user_id).toBe(USER);
        rows.set(row.place_key, row);
      }
      return route.fulfill({ status: 201, body: "" });
    }
    expect(url.searchParams.get("user_id")).toBe(`eq.${USER}`);
    if (req.method() === "DELETE") {
      const keys = url.searchParams.get("place_key") ?? "";
      for (const key of [...rows.keys()]) if (keys.includes(key)) rows.delete(key);
      return route.fulfill({ status: 204, body: "" });
    }
    return route.fulfill({ json: [...rows.values()].map(({ item }) => ({ item })) });
  });
}

const comeBack = (page: Page) =>
  page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));

test("a saved place reaches a second browser, and removing it there removes it here", async ({
  browser,
}) => {
  const rows = new Map<string, Row>();
  const laptop = await (await browser.newContext()).newPage();
  const phone = await (await browser.newContext()).newPage();
  await signedInBrowser(laptop, rows);
  await signedInBrowser(phone, rows);

  await laptop.goto("/place/meenakshi-temple", { waitUntil: "load" });
  await expect(async () => {
    const save = laptop.getByRole("button", { name: /^Save$/i }).first();
    if (await save.isVisible()) await save.click();
    expect(rows.size).toBe(1);
  }).toPass({ timeout: 20000 });

  await phone.goto("/saved", { waitUntil: "load" });
  await expect(async () => {
    await comeBack(phone);
    await expect(phone.getByRole("button", { name: /Saved Places 1/i })).toBeVisible({
      timeout: 1000,
    });
  }).toPass({ timeout: 20000 });

  await phone
    .getByRole("button", { name: /remove|delete/i })
    .first()
    .click();
  await expect.poll(() => rows.size).toBe(0);

  await laptop.goto("/saved", { waitUntil: "load" });
  await expect(async () => {
    await comeBack(laptop);
    await expect(laptop.getByRole("button", { name: /Saved Places 0/i })).toBeVisible({
      timeout: 1000,
    });
  }).toPass({ timeout: 20000 });
});
