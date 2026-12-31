import { expect, test, type Page } from "@playwright/test";

const SITE = "http://localhost:4173";
const PROJECT = new URL(
  process.env["VITE_SUPABASE_URL"] || "https://ajxnljrhueiiuwavbrra.supabase.co",
).hostname.split(".")[0];

/** The state the emailed link leaves behind: a session, and the cookie src/server.ts sets. */
async function openedFromEmail(page: Page, withResetCookie = true) {
  await page.addInitScript(() => {
    localStorage.setItem("etn_onboarding_completed", "true");
    localStorage.setItem("etn_cookie_consent", "true");
  });
  const session = {
    access_token: "test-token",
    refresh_token: "test-refresh",
    token_type: "bearer",
    expires_in: 36000,
    expires_at: Math.floor(Date.now() / 1000) + 36000,
    user: {
      id: "reset_test",
      email: "reset@example.com",
      app_metadata: {},
      user_metadata: {},
      aud: "",
    },
  };
  await page.context().addCookies([
    {
      name: `sb-${PROJECT}-auth-token`,
      value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`,
      domain: "localhost",
      path: "/",
    },
    ...(withResetCookie
      ? [{ name: "etn_password_reset", value: "1", domain: "localhost", path: "/reset-password" }]
      : []),
  ]);
  await page.route("**/api/v1/user/sync", (route) => route.fulfill({ json: { valid: true } }));
  const saved: unknown[] = [];
  await page.route(/\/auth\/v1\//, (route) => {
    const req = route.request();
    const headers = {
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "*",
      "access-control-allow-methods": "*",
    };
    if (req.method() === "PUT") saved.push(req.postDataJSON());
    return route.fulfill({ headers, json: session.user });
  });
  return saved;
}

test("the reset email leads to a form that needs only the new password", async ({ page }) => {
  const saved = await openedFromEmail(page);
  await page.goto(`${SITE}/reset-password`, { waitUntil: "load" });
  const submit = page.getByRole("button", { name: "Save new password" });
  await expect(submit).toBeEnabled({ timeout: 15000 });
  await expect(page.getByLabel(/current/i)).toHaveCount(0);

  await page.getByLabel("New Password", { exact: true }).fill("a-new-password");
  await page.getByLabel("Confirm New Password").fill("something-else");
  await submit.click();
  await expect(page.getByText("The two passwords do not match.")).toBeVisible();
  expect(saved).toEqual([]);

  await page.getByLabel("Confirm New Password").fill("a-new-password");
  await submit.click();
  await expect(page.getByRole("heading", { name: "Your new password is saved" })).toBeVisible();
  expect(saved).toEqual([expect.objectContaining({ password: "a-new-password" })]);

  await page.reload({ waitUntil: "load" });
  await expect(page.getByRole("heading", { name: /opens from the reset email/ })).toBeVisible();
});

test("a signed-in visitor who did not open a reset email gets no password form", async ({
  page,
}) => {
  await openedFromEmail(page, false);
  await page.goto(`${SITE}/reset-password`, { waitUntil: "load" });
  await expect(page.getByRole("heading", { name: /opens from the reset email/ })).toBeVisible({
    timeout: 15000,
  });
  await expect(page.locator('main input[type="password"]')).toHaveCount(0);
});
