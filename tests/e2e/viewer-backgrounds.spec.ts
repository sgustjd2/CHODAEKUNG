import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { sampleInvitations } from "@/lib/invitation/samples";
import type { Invitation } from "@/lib/invitation/types";

/**
 * A background colour is free-form (presets, palettes, a colour picker), so any theme can end up with a
 * surface its own text colours were not designed for. Every theme must stay readable on both.
 */
const LIGHT = ["jisoo-minjun", "appa-60", "cozy-home", "after-hours", "jibdeuli"];
const DARK = ["jogi-battle", "lol-quick", "dev-meetup"];
const SHARED = new Set(["dday", "attendees", "account", "guestbook"]);
const shared = sampleInvitations["jisoo-minjun"].sections.filter((s) => SHARED.has(s.type));

async function open(page: Page, sample: string, patch: Partial<Invitation>) {
  const base = sampleInvitations[sample];
  const slug = `bg-${sample}`;
  const have = new Set(base.sections.map((s) => s.type));
  const draft = { ...base, ...patch, slug, sections: patch.sections ?? [...base.sections, ...shared.filter((s) => !have.has(s.type))] };
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [`chodaekung:editor:v1:${slug}`, JSON.stringify({ draft })]);
  await page.goto(`/preview?slug=${slug}`, { waitUntil: "domcontentloaded" });
  await expect(page.locator(".iv-doc")).toBeVisible();
}

async function contrastFailures(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
  return violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(" ")} :: ${n.any[0]?.message ?? ""}`));
}

test.describe("background colour stays readable", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  for (const sample of LIGHT) {
    test(`dark background on ${sample}`, async ({ page }) => {
      await open(page, sample, { bgColor: "#1F2A44" });
      expect(await contrastFailures(page)).toEqual([]);
    });
  }
  for (const sample of DARK) {
    test(`light palette on ${sample}`, async ({ page }) => {
      await open(page, sample, { accent: "#E38B8B", bgColor: "#FDF8F2", textColor: "#3A2E2E" });
      expect(await contrastFailures(page)).toEqual([]);
    });
  }
});

test("a falling effect takes no taps and is off for reduced motion", async ({ page }) => {
  await open(page, "jisoo-minjun", { effect: "snow" });
  const fx = page.locator(".iv-fx");
  await expect(fx.locator("i")).toHaveCount(18);
  await expect(fx).toHaveCSS("pointer-events", "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(fx).toBeHidden();
});

for (const sample of [...LIGHT, ...DARK]) {
  test(`a pattern on ${sample} keeps the page colour under it`, async ({ page }) => {
    await open(page, sample, { pattern: "flower-s" });
    const doc = page.locator(".iv-doc");
    await expect(doc).toHaveCSS("background-image", /svg/);
    await expect(doc).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  });
}

test("a YouTube section embeds the no-cookie player; a tone recolours the cover photo", async ({ page }) => {
  await page.route("https://www.youtube-nocookie.com/**", (r) => r.fulfill({ body: "", contentType: "text/html" }));
  const base = sampleInvitations["jisoo-minjun"];
  const sections = [
    ...base.sections.map((s) => (s.type === "cover" ? { ...s, content: { ...s.content, tone: "mono" as const } } : s)),
    { id: "v", type: "video" as const, content: { title: [["영상"]], url: "https://youtu.be/dQw4w9WgXcQ" } },
  ];
  await open(page, "jisoo-minjun", { sections });
  await expect(page.locator(".iv-video")).toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
  await expect(page.locator(".iv-cover")).toHaveCSS("background-blend-mode", "luminosity");
});

test("a cover-only effect stays on the cover; the curtain opening clears itself", async ({ page }) => {
  await open(page, "jisoo-minjun", { effect: "snow", effectScope: "cover", opening: "curtain" });
  await expect(page.locator(".iv-curtain")).toBeHidden({ timeout: 10_000 });
  await expect(page.locator(".iv-fx")).toHaveCount(1);
  const fx = (await page.locator(".iv-fx-host .iv-fx").boundingBox())!;
  // against the wrapper, not the cover itself: the cover is scaled while its entrance animation runs
  const host = (await page.locator(".iv-fx-host").boundingBox())!;
  expect([Math.round(fx.width), Math.round(fx.height)]).toEqual([Math.round(host.width), Math.round(host.height)]);
});

test("a per-guest link greets by name; the ordinary link doesn't", async ({ page }) => {
  await open(page, "jisoo-minjun", {});
  await expect(page.locator(".iv-greet")).toHaveCount(0);
  await page.goto("/preview?slug=bg-jisoo-minjun#to=%EA%B9%80%EC%84%9C%EC%97%B0");
  await expect(page.locator(".iv-greet")).toHaveText("김서연님, 초대합니다");
});
