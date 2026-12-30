import { expect, test, type Page } from "@playwright/test";

// A browser that still holds a login, with Supabase Auth and the site's API faked.
const USER = "user_deleted_test";
const GONE = {
  status: 403,
  json: {
    code: 403,
    error_code: "user_not_found",
    msg: "User from sub claim in JWT does not exist",
  },
};
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "*",
};

async function signedInBrowser(
  page: Page,
  authReply: () => { status: number; json: unknown } | "offline",
  syncReply: () => { status: number; json: unknown },
) {
  await page.addInitScript((id) => {
    localStorage.setItem("etn_onboarding_completed", "true");
    localStorage.setItem("etn_cookie_consent", "true");
    if (!sessionStorage.getItem("seeded")) {
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem(
        "etn_auth_user",
        JSON.stringify({ id, name: "Gone", email: "gone@example.com", role: "explorer" }),
      );
    }
  }, USER);
  const session = {
    access_token: "test-token",
    refresh_token: "test-refresh",
    token_type: "bearer",
    expires_in: 36000,
    expires_at: Math.floor(Date.now() / 1000) + 36000,
    user: { id: USER, email: "gone@example.com", app_metadata: {}, user_metadata: {}, aud: "" },
  };
  const project = new URL(
    process.env["VITE_SUPABASE_URL"] || "https://ajxnljrhueiiuwavbrra.supabase.co",
  ).hostname.split(".")[0];
  await page
    .context()
    .addCookies([
      {
        name: `sb-${project}-auth-token`,
        value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`,
        domain: "localhost",
        path: "/",
      },
    ]);
  await page.route("**/api/v1/user/sync", (route) => route.fulfill(syncReply()));
  await page.route(/\/rest\/v1\/saved_/, (route) => route.fulfill({ json: [], headers: CORS }));
  await page.route(/\/auth\/v1\/logout/, (route) =>
    route.fulfill({ status: 403, json: GONE.json, headers: CORS }),
  );
  await page.route(/\/auth\/v1\/user/, (route) => {
    const reply = authReply();
    if (route.request().method() === "OPTIONS") return route.fulfill({ headers: CORS });
    return reply === "offline" ? route.abort() : route.fulfill({ ...reply, headers: CORS });
  });
}

const storedUser = (page: Page) => page.evaluate(() => localStorage.getItem("etn_auth_user"));
const authCookies = async (page: Page) =>
  (await page.context().cookies()).filter((c) => c.name.includes("auth-token") && c.value);
const REFUSED = { status: 401, json: { error: "Authentication required. Sign in to continue." } };
const ACCEPTED = {
  status: 200,
  json: {
    success: true,
    valid: true,
    user: { id: USER, email: "gone@example.com", role: "explorer" },
  },
};

test("a deleted account is signed out when the page is refreshed", async ({ page }) => {
  await signedInBrowser(
    page,
    () => GONE,
    () => REFUSED,
  );
  await page.goto("/legal/privacy", { waitUntil: "load" });
  await expect.poll(() => storedUser(page), { timeout: 15000 }).toBeNull();
  await expect.poll(async () => (await authCookies(page)).length).toBe(0);
});

test("an open tab signs out a deleted account when the visitor comes back to it", async ({
  page,
}) => {
  let deleted = false;
  let checks = 0;
  const authReply = () => {
    checks += 1;
    return deleted ? GONE : { status: 200, json: { id: USER, email: "gone@example.com" } };
  };
  await signedInBrowser(page, authReply, () => ACCEPTED);
  await page.goto("/legal/privacy", { waitUntil: "load" });
  const comeBack = () => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(async () => {
    await comeBack();
    expect(checks).toBeGreaterThan(0);
  }).toPass({ timeout: 15000 });
  expect(await storedUser(page)).toContain(USER);
  deleted = true;
  await comeBack();
  await expect.poll(() => storedUser(page), { timeout: 15000 }).toBeNull();
});

test("a network fault does not sign anyone out", async ({ page }) => {
  await signedInBrowser(
    page,
    () => "offline",
    () => ({ status: 500, json: { error: "Internal error" } }),
  );
  const asked = page.waitForRequest(/\/auth\/v1\/user/);
  await page.goto("/legal/privacy", { waitUntil: "load" });
  await asked;
  await page.waitForTimeout(1500);
  expect(await storedUser(page)).toContain(USER);
  expect((await authCookies(page)).length).toBeGreaterThan(0);
});
