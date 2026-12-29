import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Contrast is judged on the settled page: the button fades its colour in over 150ms.
test.use({ contextOptions: { reducedMotion: "reduce" } });

test("publishing a past date warns that guests would see a closed invitation", async ({ page }) => {
  await page.goto("/editor?template=jisoo-minjun");
  const editor = page.locator(".ed-mobile");
  await editor.locator(".iv-example").first().waitFor({ state: "attached" });
  const setInContentTab = async (act: () => Promise<unknown>) => {
    await editor.locator(".m-tab", { hasText: "내용" }).click();
    await act();
    await editor.locator(".m-backdrop.open").click({ position: { x: 10, y: 10 } });
  };
  const warning = page.getByRole("region", { name: "행사 날짜가 지났어요" });
  const publishDialog = async () => editor.locator('button[aria-label="발행"]').click();

  await setInContentTab(() => editor.getByLabel("행사 일시").fill("2020-01-01T12:00"));
  await publishDialog();
  await expect(warning).toBeVisible();
  await page.keyboard.press("Escape");

  await setInContentTab(() => editor.getByLabel("초대장 자동 마감").selectOption("never"));
  await publishDialog();
  await expect(page.locator(".pub-overlay.open")).toBeVisible();
  await expect(warning).toHaveCount(0);
});

test("the full-page notice (404, closed invitation) is AA", async ({ page }) => {
  await page.goto("/i/does-not-exist");
  await expect(page.getByRole("heading", { name: "초대장을 찾을 수 없어요" })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  const blocking = violations.filter((v) => v.impact === "critical" || v.impact === "serious");
  expect(blocking.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target.join(" ")} ${n.failureSummary}`).join("; ")}`)).toEqual([]);
});
