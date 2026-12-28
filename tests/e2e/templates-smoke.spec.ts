import { test, expect } from "@playwright/test";
import { waitForHydration } from "./hydration";
import { TEMPLATE_COUNT } from "@/lib/template-count";

/**
 * Templates gallery (/templates) — public browse page. Renders the 8-category gallery with cards
 * and search, category quick-nav chips are proper tap targets, and clicking a card hands off to the
 * editor seeded from that template. DB-independent.
 */
test.describe("templates (/templates)", () => {
  test("renders gallery: categories, cards, search, no runtime errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e}`));
    page.on("console", (m) => {
      if (m.type() === "error" && !/ERR_NAME_NOT_RESOLVED|Failed to load resource|net::ERR/i.test(m.text())) errors.push(m.text());
    });

    await page.goto("/templates", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".head-title")).toBeVisible();
    await expect(page.locator(".cat-nav a")).toHaveCount(8); // 8 shared categories
    await expect(page.locator(".tpl").first()).toBeVisible(); // template cards
    await expect(page.locator(".search input")).toBeVisible();
    expect(errors, `runtime errors:\n${errors.join("\n")}`).toEqual([]);
  });

  test("a phone shows two templates per row without sideways scrolling", async ({ page }) => {
    await page.goto("/templates", { waitUntil: "domcontentloaded" });
    for (const width of [390, 360]) {
      await page.setViewportSize({ width, height: 800 });
      const [a, b] = await page.locator("#cat-wedding .tpl").evaluateAll((els) => els.slice(0, 2).map((e) => e.getBoundingClientRect().top));
      expect(a, `${width}px`).toBe(b);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width);
    }
  });

  test("the advertised template count matches the gallery", async ({ page }) => {
    await page.goto("/templates", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".tpl")).toHaveCount(TEMPLATE_COUNT);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".hero-meta")).toContainText(`${TEMPLATE_COUNT}종`);
  });

  test("category quick-nav chips meet the 44px touch-target minimum", async ({ page }) => {
    await page.goto("/templates", { waitUntil: "domcontentloaded" });
    const chips = page.locator(".cat-nav a");
    const n = await chips.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      const box = await chips.nth(i).boundingBox();
      expect(box, `chip #${i} has no layout box`).not.toBeNull();
      expect(box!.height, `chip #${i} tap-target height`).toBeGreaterThanOrEqual(44);
    }
  });

  test("clicking a template card opens the editor seeded from it", async ({ page }) => {
    await page.goto("/templates", { waitUntil: "domcontentloaded" });
    await page.locator(".tpl").first().click();
    await expect(page).toHaveURL(/\/editor(\?|$)/);
    await expect(page.locator(".ed-mobile")).toBeVisible(); // editor shell on the iPhone profile
  });

  test("search filters cards, and every example in the placeholder finds something", async ({ page }) => {
    await page.goto("/templates", { waitUntil: "domcontentloaded" });
    await waitForHydration(page, ".search input");
    const cards = page.locator(".tpl");
    const all = await cards.count();
    const input = page.locator(".search input");
    const examples = (await input.getAttribute("placeholder"))!.split("예: ")[1].split(", ");
    for (const q of [...examples, "청첩장"]) {
      await input.fill(q);
      expect(await cards.count(), q).toBeGreaterThan(0);
      expect(await cards.count(), q).toBeLessThan(all);
    }
    const banner = page.getByText("여기에 없는 이벤트도");
    await expect(banner).toBeHidden(); // results first
    await expect(page.locator(".cat-nav a")).toHaveCount(8); // chips stay, so the box doesn't jump
    await expect(page.locator(".cat-nav a[aria-disabled]")).not.toHaveCount(0);
    await input.fill("zzzz");
    await expect(cards).toHaveCount(0);
    await expect(page.getByRole("status")).toContainText("맞는 템플릿이 없어요");
    await expect(banner).toBeVisible(); // "make your own" is the way out of an empty result
    await input.fill("");
    await expect(cards).toHaveCount(all);
    await expect(page.locator(".search")).toHaveCSS("outline-style", "solid"); // focused box shows a ring
  });

  test("sort reorders cards within a category", async ({ page }) => {
    await page.goto("/templates", { waitUntil: "domcontentloaded" });
    await waitForHydration(page, ".sort select");
    const names = page.locator("#cat-wedding .tpl .name");
    const curated = await names.allTextContents();
    await page.locator(".sort select").selectOption("이름순");
    await expect(names).toHaveText([...curated].sort((a, b) => a.localeCompare(b, "ko")));
    await page.locator(".sort select").selectOption("최신순");
    await expect(page.locator("#cat-wedding .tpl .badge").first()).toHaveText("신규");
    await page.locator(".sort select").selectOption("인기순");
    await expect(names).toHaveText(curated);
  });

  test("Enter on a card's heart toggles it instead of opening the editor", async ({ page }) => {
    await page.goto("/templates", { waitUntil: "domcontentloaded" });
    await waitForHydration(page, ".tpl .fav");
    const heart = page.locator(".tpl .fav").nth(1);
    await expect(heart).toHaveAttribute("aria-pressed", "false");
    await heart.press("Enter");
    await expect(heart).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/\/templates$/);
  });

  test("the custom-event modal's mood and sections reach the editor", async ({ page }) => {
    await page.goto("/templates", { waitUntil: "domcontentloaded" });
    await waitForHydration(page, ".ceb-btn");
    await page.locator(".ceb-btn").click();
    await page.locator("#ceName").fill("캠핑장 봄맞이");
    await page.getByRole("button", { name: "강렬하게" }).click(); // → battle theme
    await page.getByRole("checkbox", { name: "메뉴·준비물" }).check();
    await page.getByRole("checkbox", { name: "장소·지도" }).uncheck();
    await page.getByRole("button", { name: /이 이벤트로 시작/ }).click();

    await expect(page.locator(".cep-mood.active")).toHaveText("강렬하게");
    for (const n of [2, 3, 4]) {
      await page.getByRole("button", { name: /다음/ }).click();
      await expect(page.locator(".progress-text")).toContainText(`Step ${n} `);
    }
    await page.getByRole("button", { name: /에디터로 이동/ }).click();

    const sections = page.locator(".ed-mobile [data-sec-id]");
    await expect(page.locator('.ed-mobile [data-sec-id^="menu-"]')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.ed-mobile [data-sec-id^="versus-"]')).toHaveCount(1); // the battle theme's own flow
    await expect(sections.filter({ has: page.locator('[data-edit^="cards."]') }).locator(".iv-example").first()).toBeVisible(); // borrowed example = hint
    await expect(page.locator('.ed-mobile [data-sec-id^="location-"]')).toHaveCount(0);
  });
});
