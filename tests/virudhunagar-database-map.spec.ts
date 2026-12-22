import { test, expect } from "@playwright/test";
import { resolvePlace, KNOWN_DESTINATIONS } from "../src/lib/data/canonical-places";

test.describe("Virudhunagar Database & Map Resolution Test Suite", () => {

  test("1. Verify Virudhunagar client-side & typo resolution ('virudhunagr')", async () => {
    // Exact canonical lookup
    const canonical = KNOWN_DESTINATIONS["virudhunagar"];
    expect(canonical).toBeDefined();
    expect(canonical.district).toBe("Virudhunagar");
    expect(canonical.latitude).toBeCloseTo(9.5872, 2);
    expect(canonical.longitude).toBeCloseTo(77.9514, 2);

    // User typo lookup ('virudhunagr')
    const resolvedTypo = resolvePlace("virudhunagr");
    expect(resolvedTypo).not.toBeNull();
    expect(resolvedTypo?.district).toBe("Virudhunagar");
    expect(resolvedTypo?.latitude).toBeCloseTo(9.5872, 2);

    // Srivilliputhur lookup
    const resolvedAndal = resolvePlace("srivilliputhur");
    expect(resolvedAndal).not.toBeNull();
    expect(resolvedAndal?.district).toBe("Virudhunagar");
    expect(resolvedAndal?.latitude).toBeCloseTo(9.5097, 2);
  });

  test("2. The Virudhunagar page lists Srivilliputhur", async ({ page }) => {
    await page.goto("/districts/virudhunagar");
    await expect(page.locator("#district-panel")).toContainText("Srivilliputhur");
  });
});
