import { expect, test } from "@playwright/test";

// Admin pages on a phone must not widen the document: wide tables scroll inside
// their own frame, and header actions wrap instead of pushing the page sideways.
// Needs an admin account on a running stage, e.g. `KEEP=1 bash
// scripts/learning_e2e/run.sh` (its first user `learner` is the admin).
const BASE_URL = process.env.WEB_BASE_URL || "http://127.0.0.1:3020";
const USERNAME = process.env.E2E_ADMIN_USERNAME;
const PASSWORD = process.env.E2E_ADMIN_PASSWORD;

const adminPages = [
  "/admin/users",
  "/admin/review",
  "/admin/catalog",
  "/admin/quota",
] as const;

for (const colorScheme of ["light", "dark"] as const) {
  test(`admin pages fit a 375px phone (${colorScheme})`, async ({ browser }) => {
    test.skip(!USERNAME || !PASSWORD, "set E2E_ADMIN_USERNAME and E2E_ADMIN_PASSWORD");
    test.setTimeout(240_000);
    const context = await browser.newContext({
      viewport: { width: 375, height: 812 },
      colorScheme,
      reducedMotion: "reduce",
    });
    const login = await context.request.post(`${BASE_URL}/api/auth/login`, {
      data: { username: USERNAME, password: PASSWORD },
    });
    expect(login.ok()).toBe(true);
    const page = await context.newPage();

    for (const path of adminPages) {
      await test.step(path, async () => {
        await page.goto(`${BASE_URL}${path}`, { waitUntil: "load", timeout: 180_000 });
        await expect(page.locator("main, body").first()).toBeVisible();
        await page.waitForTimeout(1500);
        expect(new URL(page.url()).pathname).toBe(path);
        const layout = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          documentWidth: document.documentElement.scrollWidth,
        }));
        expect(layout.documentWidth, `${path} overflows (${colorScheme})`).toBeLessThanOrEqual(
          layout.viewport + 1,
        );
      });
    }
    await context.close();
  });
}
