import { test, expect } from "@playwright/test";

/**
 * Landing (/) — the public top of the funnel. Renders, the primary CTAs point at create/templates,
 * and footer links meet the 44px touch-target minimum (a11y — CLAUDE.md §10). All DB-independent.
 */
test.describe("landing (/)", () => {
  test("renders with hero + primary CTAs, no runtime errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e}`));
    page.on("console", (m) => {
      if (m.type() === "error" && !/ERR_NAME_NOT_RESOLVED|Failed to load resource|net::ERR/i.test(m.text())) errors.push(m.text());
    });

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".hero-title")).toBeVisible();
    await expect(page.locator('.hero-actions a[href="/new"]')).toBeVisible();
    await expect(page.locator('.hero-actions a[href="/templates"]')).toBeVisible();
    expect(errors, `runtime errors:\n${errors.join("\n")}`).toEqual([]);
  });

  test("footer links meet the 44px touch-target minimum", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const links = page.locator(".footer-col a");
    const n = await links.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      const box = await links.nth(i).boundingBox();
      expect(box, `footer link #${i} has no layout box`).not.toBeNull();
      expect(box!.height, `footer link #${i} tap-target height`).toBeGreaterThanOrEqual(44);
    }
  });

  test("템플릿 구경하기 → /templates gallery", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.locator('.hero-actions a[href="/templates"]').click();
    await expect(page).toHaveURL(/\/templates$/);
    await expect(page.locator(".head-title")).toBeVisible();
  });

  // body hides horizontal overflow, so measure the elements — the page width alone never grows.
  test("hero fits narrow phones: eyebrow on one line, nothing cut off", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    for (const width of [390, 360, 320]) {
      await page.setViewportSize({ width, height: 700 });
      const eyebrow = page.locator(".hero-eyebrow");
      const lines = await eyebrow.evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
      });
      expect(lines, `${width}px: lines of text`).toBe(1);
      const rightEdges = await page.locator(".hero-eyebrow, .hero-title, .hero-sub, .hero-actions a").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().right));
      expect(Math.max(...rightEdges), `${width}px: rightmost hero element`).toBeLessThanOrEqual(width + 1); // sub-pixel rounding
    }
  });

  test("each template card opens the editor seeded from that template", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const cards = page.locator(".templates-row a.tpl-card");
    await expect(cards).toHaveCount(5);
    for (let n = 0; n < 5; n++) await expect(cards.nth(n)).toHaveAttribute("href", /^\/editor\?template=/);
    await cards.first().click();
    await expect(page).toHaveURL(/\/editor/);
    await expect(page.locator(".ed-mobile")).toBeVisible();
  });
});
