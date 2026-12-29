import { test, expect } from "@playwright/test";

/** 연락하기 · 교통 안내: added from the editor, filled in the inspector, read by guests. */

test("a contact gets call/text links once it has a number; nobody else is listed", async ({ page }) => {
  await page.goto("/editor?template=jisoo-minjun");
  const editor = page.locator(".ed-mobile");
  await editor.locator(".iv-example").first().waitFor({ state: "attached" });
  await editor.locator(".m-tab", { hasText: "섹션" }).click();
  for (const name of ["연락하기", "교통 · 주차"]) {
    await editor.getByRole("button", { name: "+ 섹션 추가" }).click();
    await editor.locator(".m-sec-pick button", { hasText: name }).click();
  }
  await editor.locator(".m-backdrop.open").click({ position: { x: 10, y: 10 } });

  await editor.locator(".m-tab", { hasText: "내용" }).click();
  const group = editor.locator(".insp-group", { has: page.getByRole("heading", { name: "연락하기" }) });
  await group.getByLabel("이름").first().fill("민준");
  await group.getByLabel("전화번호").first().fill("010-1234-5678");
  await editor.locator(".m-backdrop.open").click({ position: { x: 10, y: 10 } });
  await expect(editor.getByRole("link", { name: "민준에게 전화" })).toHaveAttribute("href", "tel:01012345678");

  // what a guest gets: the person with a number only; the untouched ○○ directions are dropped at publish
  const [guest] = await Promise.all([
    page.context().waitForEvent("page"),
    editor.getByRole("button", { name: "미리보기" }).click(),
  ]);
  await expect(guest.getByRole("link", { name: "민준에게 전화" })).toHaveAttribute("href", "tel:01012345678");
  await expect(guest.getByRole("link", { name: "민준에게 문자" })).toHaveAttribute("href", "sms:01012345678");
  // 신부 has no number: one card in this section (the 계좌 cards are another section)
  const section = guest.locator(".iv-account", { has: guest.getByRole("heading", { name: "연락하기" }) });
  await expect(section.locator(".acc-card")).toHaveCount(1);
  await expect(guest.getByRole("heading", { name: "교통 · 주차" })).toBeVisible();
});
