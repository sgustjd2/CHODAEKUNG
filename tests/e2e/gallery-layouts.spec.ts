import { test, expect } from "@playwright/test";
import { blankInvitation, exampleSection, sampleInvitations } from "@/lib/invitation/samples";
import type { GalleryLayout, Section, ThemeId } from "@/lib/invitation/types";

const LAYOUTS: GalleryLayout[] = ["grid", "three", "masonry", "slide", "stack"];
const images = ["romantic_wedding", "wedding_gallery_1", "wedding_gallery_2", "hero_flatlay", "minimal_birthday"].map((src) => ({ src }));

for (const theme of ["romantic", "minimal", "cute", "editorial", "developer", "timeline"] as ThemeId[]) {
  test(`${theme}: every gallery arrangement shows all photos without widening the page`, async ({ page }) => {
    const gallery = exampleSection("gallery", theme) as Extract<Section, { type: "gallery" }>;
    const sections = LAYOUTS.map((layout) => ({ ...gallery, id: `gallery-${layout}`, content: { ...gallery.content, images, layout } }));
    const slug = `shots-${theme}`;
    const draft = { ...blankInvitation(theme), slug, sections };
    await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [`chodaekung:editor:v1:${slug}`, JSON.stringify({ draft })]);
    await page.goto(`/preview?slug=${slug}`);
    for (const layout of LAYOUTS) await expect(page.locator(`.iv-shots-${layout} img`)).toHaveCount(images.length);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    // 넘겨보기: the next photo peeks in, so it reads as swipeable
    const shown = await page.locator(".iv-shots-slide").evaluate((box) => box.querySelector("img")!.getBoundingClientRect().width / box.getBoundingClientRect().width);
    expect(shown).toBeLessThan(0.9);
  });
}

test("the creator picks an arrangement and reorders the photos", async ({ page }) => {
  await page.goto("/editor?template=jisoo-minjun");
  const editor = page.locator(".ed-mobile");
  await editor.locator(".iv-example").first().waitFor({ state: "attached" });
  const sample = sampleInvitations["jisoo-minjun"].sections.find((s) => s.type === "gallery") as Extract<Section, { type: "gallery" }>;
  await editor.locator(".m-tab", { hasText: "내용" }).click();
  await editor.getByRole("button", { name: "넘겨보기" }).click();
  const shots = editor.locator(".iv-shots-slide img");
  await expect(shots).toHaveCount(sample.content.images.length);
  const second = await shots.nth(1).getAttribute("src");
  await editor.getByRole("button", { name: "사진 2 앞으로" }).click();
  await expect(shots.first()).toHaveAttribute("src", second!);
});
