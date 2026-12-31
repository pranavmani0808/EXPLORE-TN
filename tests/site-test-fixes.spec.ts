import { test, expect, type Page } from "@playwright/test";

const place = (id: string, name: string, extra: object = {}) => ({
  id,
  name,
  category: "tourist-spots",
  categoryLabel: "Lake",
  tagline: `${name} in Tamil Nadu.`,
  description: `${name} in Tamil Nadu.`,
  latitude: 11.41,
  longitude: 76.7,
  image: "",
  address: "",
  timings: "",
  highlights: [],
  dbCategory: "lakes",
  state: "Tamil Nadu",
  district: "the-nilgiris",
  ...extra,
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("etn_onboarding_completed", "true");
    localStorage.setItem("etn_cookie_consent", "true");
  });
  await page.route("**/api/v1/catalogue", (route) =>
    route.fulfill({
      json: [1, 2, 3, 4, 5, 6].map((n) =>
        place(`test-lake-${n}`, `Test Lake ${n}`, { latitude: 11.4 + n / 100 }),
      ),
    }),
  );
});

test("The sign-in page never shows text from the link", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/sign-in?error=Your+account+is+locked.+Call+this+number", { waitUntil: "load" });
  await expect(page.getByText(/This sign-in link did not work/)).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Call this number");
  await page.goto("/auth/callback?error_description=Call+this+number", { waitUntil: "load" });
  await expect(page.getByText(/This sign-in link did not work/)).toBeVisible({ timeout: 10000 });
  await expect(page.locator("body")).not.toContainText("Call this number");
  expect(errors.filter((e) => /hydrat|418/i.test(e))).toEqual([]);
});

test("Sign-in, sign-up, onboarding and maintenance are in Tamil in Tamil mode", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([{ name: "etn-lang", value: "ta", url: baseURL! }]);
  for (const path of ["/sign-in", "/sign-up", "/onboarding", "/maintenance"]) {
    await page.goto(path, { waitUntil: "load" });
    await expect(page.locator("h1")).toHaveText(/[\u0B80-\u0BFF]/);
    const english = await page.evaluate(() =>
      document.body.innerText
        .split("\n")
        .map((s) => s.trim())
        .filter(
          (s) =>
            /[A-Za-z]{3}/.test(s) &&
            !/[\u0B80-\u0BFF]/.test(s) &&
            !/^(ExploreTN|English|© \d)/.test(s),
        ),
    );
    expect(english, path).toEqual([]);
  }
});

test("The district list has plain names, each once", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  const list = page.getByRole("dialog").getByRole("combobox", { name: "District" });
  await expect(async () => {
    await page.getByRole("button", { name: "Destinations" }).first().click({ timeout: 2000 });
    await expect(list).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 20000 });
  await expect(list.locator("option", { hasText: "Tirupati" })).toHaveText(["Tirupati"]);
  const names = await list.locator("option").allInnerTexts();
  expect(names).toContain("Chittoor");
  expect(names.filter((n) => /-\(|^Thiruvarur$/.test(n))).toEqual([]);
});

async function askForPlan(page: Page, plan: { status: number; json: object }) {
  await page.route("**/api/v1/planner/ai", (route) => {
    const { step } = route.request().postDataJSON() as { step: string };
    if (step === "plan") return route.fulfill(plan);
    return route.fulfill({
      json: {
        data: {
          action: "plan",
          destination: "Ooty",
          days: 2,
          interests: [],
          wishes: "",
          origin: null,
          stops: [],
          places: [],
          reply: "",
          tip: "",
          ticket: "a.b.c",
        },
      },
    });
  });
  await page.goto("/planner", { waitUntil: "load" });
  await expect(async () => {
    await page.getByRole("button", { name: "3 days in Ooty" }).click({ timeout: 2000 });
    // The page only answers once its script has started.
    await expect(page.getByText(/^Planning\.\.\.$|Here is your/).first()).toBeVisible({
      timeout: 1500,
    });
  }).toPass({ timeout: 20000 });
}

for (const [name, answer] of [
  ["the AI is too slow", { status: 503, json: { reason: "nvidia_timeout" } }],
  ["the pass for a counted plan is refused", { status: 429, json: { reason: "guest_limit" } }],
] as const)
  test(`A visitor still gets a plan when ${name}, and is told how it was made`, async ({
    page,
  }) => {
    await askForPlan(page, answer);
    await expect(page.getByText(/Here is your 2 day plan for Ooty/)).toBeVisible({
      timeout: 20000,
    });
    await expect(page.getByText(/The AI planner is busy right now/)).toBeVisible();
    await expect(page.getByText(/You have made 3 plans today/)).toHaveCount(0);
  });

test("The planner knows Kodaikanal, one of its own suggestions", async ({ page }) => {
  await page.route("**/api/v1/catalogue", (route) =>
    route.fulfill({
      json: [1, 2, 3, 4, 5, 6].map((n) =>
        place(`kodai-${n}`, `Kodai Spot ${n}`, {
          latitude: 10.23 + n / 500,
          longitude: 77.489,
          district: "dindigul",
        }),
      ),
    }),
  );
  // Without the AI the site's own rules read the message, and the town is looked up the same way.
  await page.route("**/api/v1/planner/ai", (route) =>
    route.fulfill({ status: 503, json: { reason: "nvidia_timeout" } }),
  );
  await page.goto("/planner", { waitUntil: "load" });
  await expect(async () => {
    await page.getByRole("button", { name: "Weekend in Kodaikanal" }).click({ timeout: 2000 });
    await expect(page.getByText(/^Planning\.\.\.$|Here is your|I do not know/).first()).toBeVisible(
      { timeout: 1500 },
    );
  }).toPass({ timeout: 20000 });
  await expect(page.getByText(/Here is your 2 day plan for Kodaikanal/)).toBeVisible({
    timeout: 20000,
  });
});
