import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.use({ contextOptions: { reducedMotion: "reduce" } });

/** The quiet wedding looks: offered first for weddings, readable, and with no rose left over. */
for (const slug of ["wedding-white", "wedding-gray"]) {
  test(`${slug} is readable and stays monochrome`, async ({ page }) => {
    await page.goto(`/i/${slug}`);
    await expect(page.locator(".iv-doc")).toBeVisible();
    const tint = await page.locator(".iv-section.iv-tint").first().evaluate((e) => getComputedStyle(e).backgroundColor);
    expect(tint).not.toContain("227, 139, 139");
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.filter((v) => v.impact === "critical" || v.impact === "serious").map((v) => `${v.id} ${v.nodes.map((n) => n.target.join(" "))}`)).toEqual([]);
  });
}

test("a wedding in /new starts from the white look, with rose still on offer", async ({ page }) => {
  await page.goto("/new");
  for (let i = 0; i < 2; i++) await page.getByRole("button", { name: /다음/ }).click();
  for (const name of ["모던 화이트", "모던 그레이", "로맨틱 템플릿"]) await expect(page.getByText(name).first()).toBeVisible();
  await page.getByRole("button", { name: /다음/ }).click();
  await page.getByRole("button", { name: /에디터|편집|만들/ }).last().click();
  await expect(page).toHaveURL(/\/editor/);
  await expect(page.locator(".gcover-frame:visible")).toBeVisible();
});

test("혼주: guests read both lines, a template shows them as examples, the panel rewrites them", async ({ page }) => {
  await page.goto("/i/wedding-white");
  await expect(page.locator(".iv-family p")).toHaveText(["김○○ · 박○○의 아들 민준", "이○○ · 최○○의 딸 지수"]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/editor?template=wedding-white");
  const father = page.locator('[data-edit="sides.0.father"]:visible');
  await expect(father).toHaveClass(/iv-example/); // untouched → left out on publish, like other examples
  await page.getByLabel("아버지").first().fill("故 김철수");
  await expect(father).toHaveText("故 김철수");
  await expect(father).not.toHaveClass(/iv-example/);
});

test("publishing says the example bank accounts are left out", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/editor?template=wedding-white");
  await page.getByRole("button", { name: /발행 · 공유/ }).first().click();
  await expect(page.getByText("계좌 2개는 손님에게 보이지 않아요")).toBeVisible();
});
