import { test, expect, type Page } from "@playwright/test";
import { waitForHydration } from "./hydration";

/**
 * Mobile smoke: the /new wizard → editor happy path on an iPhone profile. Guards the mobile
 * behaviours we care about: the wizard's category taxonomy matches the /templates gallery, the
 * basics entered up front land in the editor (venue on the cover chip + WHERE card, not the
 * template sample), untouched template examples show as gray hints, inline tap-to-edit commits,
 * and the publish dialog opens and its 발행하기 button is reachable within the viewport.
 */

// The 8 categories shared with the /templates gallery (order matters).
const CATEGORIES = [
  "결혼 · 기념일",
  "생일 · 돌잔치",
  "집들이 · 홈파티",
  "스포츠 배틀",
  "게이밍 · 롤",
  "아웃도어",
  "취미 소모임",
  "파티 · 이벤트",
];

/** Advance the wizard, waiting for `expectVisible` to appear — retrying the click once, since the
 * step panels animate in and a single click can occasionally land before the panel is interactive. */
async function next(page: Page, expectVisible: ReturnType<Page["locator"]>) {
  const btn = page.getByRole("button", { name: /다음/ });
  await btn.click();
  try {
    await expectVisible.waitFor({ state: "visible", timeout: 6_000 });
  } catch {
    await btn.click();
    await expectVisible.waitFor({ state: "visible", timeout: 10_000 });
  }
}

/** Drive the /new wizard with a known event + basics, then open the editor. */
async function createFromWizard(page: Page) {
  await page.goto("/new", { waitUntil: "domcontentloaded" });
  await waitForHydration(page, ".event-card"); // prerendered: a pre-hydration card tap is dropped
  const card = page.getByText("동호회 모임", { exact: true });
  await card.scrollIntoViewIfNeeded();
  await card.click();

  const title = page.getByPlaceholder("예: 지수 · 민준의 결혼식");
  await next(page, title); // step 1 → 2
  await title.fill("강남 번개모임");
  await page.getByPlaceholder(/저희의 시작/).fill("금요일 저녁 한잔");
  await page.locator('input[type="date"]').fill("2026-10-02");
  await page.locator('input[type="time"]').fill("19:30");
  await page.getByPlaceholder("장소명 · 주소").fill("강남역 포차거리");

  await next(page, page.getByRole("heading", { name: /스타일/ })); // step 2 → 3 (템플릿)
  await next(page, page.getByRole("button", { name: /에디터로 이동/ })); // step 3 → 4 (완료)
  await page.getByRole("button", { name: /에디터로 이동/ }).click();

  await page.waitForSelector(".ed-mobile", { timeout: 30_000 });
  await expect(page.locator('.ed-mobile [data-sec-id="cover"]')).toBeVisible();
}

test("Step 1 categories match the /templates gallery taxonomy", async ({ page }) => {
  await page.goto("/new", { waitUntil: "domcontentloaded" });
  const labels = page.locator(".egh-label");
  // 8 shared categories + the trailing 기타(Custom) group.
  await expect(labels).toHaveText([...CATEGORIES, "기타"]);
  // each of the 8 category headers carries an icon chip (visual parity with /templates)
  expect(await page.locator(".egh-icon").count()).toBeGreaterThanOrEqual(CATEGORIES.length);
});

test("wizard basics land in the editor; untouched examples are gray hints", async ({ page }) => {
  await createFromWizard(page);

  const details = page.locator('.ed-mobile [data-sec-id="details"]').first();
  // generous timeout: first /editor hit compiles on the dev server before the seed-applied render
  await expect(details).toContainText("강남역 포차거리", { timeout: 25_000 }); // wizard venue, not the 홍대 sample
  await expect(details).not.toContainText("홍대");

  // the wizard-filled venue chip is solid; an untouched example (the 2시간 chip) is ghosted
  await expect(page.locator('.ed-mobile [data-edit="badges.1.label"]').first()).not.toHaveClass(/iv-example/);
  await expect(page.locator('.ed-mobile [data-edit="badges.2.label"]').first()).toHaveClass(/iv-example/);
});

test("inline tap-to-edit commits a change in the preview", async ({ page }) => {
  await createFromWizard(page);
  // a solid (wizard-filled) field: place cursor at end and append, then commit with Enter.
  const chip = page.locator('.ed-mobile [data-edit="badges.1.label"]').first();
  await chip.tap();
  await page.keyboard.press("End");
  await page.keyboard.type(" (수정)");
  await page.keyboard.press("Enter");
  await expect(chip).toContainText("(수정)");
});

test("publish dialog opens on mobile and 발행하기 is reachable", async ({ page }) => {
  await createFromWizard(page);
  await page.locator('.ed-mobile button[aria-label="발행"]').click();

  const overlay = page.locator(".pub-overlay.open");
  await expect(overlay).toBeVisible();

  // scroll the modal to its footer; the publish button must sit within the viewport height.
  // the mobile top bar has its own .m-title; its flex column must not reach the dialog heading
  await expect(page.locator(".pub-modal .m-title")).toHaveCSS("display", "block");
  await page.locator(".pub-modal").evaluate((m) => (m.scrollTop = m.scrollHeight));
  const foot = page.getByRole("button", { name: /발행하기/ });
  await expect(foot).toBeVisible();
  const box = await foot.boundingBox();
  const vh = page.viewportSize()!.height;
  expect(box).not.toBeNull();
  expect(box!.y + box!.height).toBeLessThanOrEqual(vh + 1);
});

test("the wizard's cover photo box is wired to an upload", async ({ page }) => {
  await page.route("**/storage/v1/**", (r) => r.abort()); // never write to a real bucket from a test
  await page.goto("/new", { waitUntil: "domcontentloaded" });
  await waitForHydration(page, ".event-card");
  await page.getByText("동호회 모임", { exact: true }).click();
  await next(page, page.getByPlaceholder("예: 지수 · 민준의 결혼식"));
  await page.getByLabel("대표 사진 선택").setInputFiles("public/assets/photos/cute_housewarming.jpg");
  // With no storage to reach, the upload's own error is the proof that choosing a file does something.
  await expect(page.locator(".u-error")).toBeVisible();
});

test("the publish dialog lists what still reads as the template's example", async ({ page }) => {
  await createFromWizard(page);
  await page.locator('.ed-mobile button[aria-label="발행"]').click();
  // the wizard date above is past, so the dialog also has its 마감 warning box
  const box = page.locator(".pub-examples", { hasText: "아직 예시 그대로" });
  await expect(box).toContainText("정보 딱이만큼"); // an untouched example heading
  await expect(box).toContainText(/예시뿐인 .+ 섹션은 통째로 빠져요/); // the timeline, all example rows
  await expect(box).not.toContainText("강남 번개모임"); // what the creator typed is theirs
  await expect(box).toContainText(/목록 항목 \d+개는 빠져요/);
});

test("the publish dialog says when the template's photos are still in use", async ({ page }) => {
  await page.goto("/editor?template=jisoo-minjun");
  await page.locator(".ed-mobile .iv-example").first().waitFor({ state: "attached" });
  await page.locator('.ed-mobile button[aria-label="발행"]').click();
  const box = page.getByRole("region", { name: "아직 예시 그대로인 곳이 있어요" });
  await expect(box).toContainText("예시 사진 5장");
  await expect(box).toContainText("2027.05.15 12:00 (템플릿 날짜)");
  await expect(box).toContainText("‘내용’ 탭에서");
});

test("a section added while editing is an example too", async ({ page }) => {
  await page.goto("/editor?template=beongae");
  const editor = page.locator(".ed-mobile");
  await editor.locator(".iv-example").first().waitFor({ state: "attached" });
  await editor.locator(".m-tab", { hasText: "섹션" }).click();
  await editor.getByRole("button", { name: "+ 섹션 추가" }).click();
  await editor.locator(".m-sec-pick button", { hasText: "안내" }).click();
  // gray hint in the preview, like the template's own sections
  await expect(editor.locator('[data-sec-id^="notice-"] .iv-example').first()).toBeAttached();
  await editor.locator(".m-backdrop.open").click({ position: { x: 10, y: 10 } }); // close the sheet
  await editor.locator('button[aria-label="발행"]').click();
  // untouched, so it's left out whole rather than published as a bare heading
  await expect(page.getByRole("region", { name: "아직 예시 그대로인 곳이 있어요" })).toContainText(/예시뿐인 .*‘안내’.*섹션은 통째로 빠져요/);
});

test("an added 인터뷰's example questions are hints, and typing over one keeps it", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/editor?template=jisoo-minjun");
  const editor = page.locator(".ed-mobile");
  await editor.locator(".iv-example").first().waitFor({ state: "attached" });
  await editor.locator(".m-tab", { hasText: "섹션" }).click();
  await editor.getByRole("button", { name: "+ 섹션 추가" }).click();
  await editor.locator(".m-sec-pick button", { hasText: "인터뷰" }).click();
  const hints = editor.locator('[data-sec-id^="interview-"] .iv-example[data-edit^="items."]');
  await expect(hints).toHaveCount(4); // two questions, two answers: untouched pairs drop out on publish
  await editor.locator(".m-backdrop.open").click({ position: { x: 10, y: 10 } });
  const answer = editor.locator('[data-sec-id^="interview-"] [data-edit="items.0.a"]');
  await answer.click();
  await answer.fill("직접 쓴 답");
  await answer.blur();
  await expect(answer).toHaveText("직접 쓴 답");
  await expect(hints).toHaveCount(3);
  expect(errors).toEqual([]);
});

test("clearing a field and typing anew doesn't take the editor down", async ({ page }) => {
  await page.goto("/editor?template=jisoo-minjun");
  const editor = page.locator(".ed-mobile");
  await editor.locator(".iv-example").first().waitFor({ state: "attached" });
  // one plain line, one rich heading (lines with accent runs)
  for (const sel of ['[data-sec-id="cover"] [data-edit="eyebrow"]', '[data-sec-id="message"] [data-edit="title"]']) {
    const field = editor.locator(sel);
    await field.click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Delete");
    await page.keyboard.type("new words");
    await field.blur();
    await expect(field).toHaveText("new words");
  }
  await expect(page.getByRole("heading", { name: "문제가 발생했어요" })).toHaveCount(0);
});

test("untouched 준비물 and trip-day rows are left out, and the publish dialog says so", async ({ page }) => {
  await page.goto("/editor?template=yangyang-mt");
  const editor = page.locator(".ed-mobile");
  await expect(editor.locator(".check-item.example").first()).toBeAttached();
  await editor.locator('button[aria-label="발행"]').click();
  const box = page.getByRole("region", { name: "아직 예시 그대로인 곳이 있어요" });
  await expect(box).toContainText("섹션은 통째로 빠져요");
});

test("changing 행사 일시 carries into the cover and date card", async ({ page }) => {
  await page.goto("/editor?template=jisoo-minjun");
  const editor = page.locator(".ed-mobile");
  await editor.locator(".iv-example").first().waitFor({ state: "attached" });
  await editor.locator(".m-tab", { hasText: "내용" }).click();
  await editor.getByLabel("행사 일시").fill("2027-09-04T11:30");
  await expect(editor.locator('[data-edit="dateLabel"]').first()).toHaveText("2027 · 09 · 04 · SAT");
  await expect(editor.locator(".iv-section .iv-title").filter({ hasText: "2027. 09. 04" })).toContainText("11:30");
  await expect(editor.locator(".iv-cal-head")).toHaveText("Sep 2027");
});

test("the cover plays an intro when motion is on, and not when the device asks for less", async ({ page }) => {
  await page.goto("/i/jisoo-minjun");
  const intro = () => page.evaluate(() => document.getAnimations().map((a) => (a as CSSAnimation).animationName).filter((n) => n?.startsWith("iv-")));
  await expect.poll(intro).toContain("iv-drift");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(intro).toEqual([]);
});

test("the gaming cover keeps its photo behind the title", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); // measure the layout, not a zoom in progress
  await page.goto("/i/lol-quick");
  const cover = (await page.locator(".g-cover").boundingBox())!;
  const photo = (await page.locator(".g-bg").boundingBox())!;
  const title = (await page.locator(".g-title").boundingBox())!;
  expect(Math.round(photo.height)).toBe(Math.round(cover.height));
  expect(title.y + title.height).toBeLessThanOrEqual(cover.y + cover.height);
});

test("the envelope opening is opt-in, clears itself, and a tap skips it", async ({ page }) => {
  await page.goto("/editor?template=jisoo-minjun");
  const editor = page.locator(".ed-mobile");
  await editor.locator(".iv-example").first().waitFor({ state: "attached" });
  await editor.locator(".m-tab", { hasText: "효과" }).click();
  await editor.getByRole("button", { name: "봉투 열기" }).click();
  await expect(page.locator(".iv-open")).toHaveCount(0); // never over the editing preview
  await page.waitForFunction(() => localStorage.getItem("chodaekung:editor:v1:new")?.includes('"opening":"envelope"'));

  await page.goto("/preview?slug=new");
  await expect(page.locator(".iv-open")).toBeVisible();
  await expect(page.locator(".iv-open")).toBeHidden({ timeout: 10_000 }); // on its own

  await page.reload();
  await waitForHydration(page, ".iv-open");
  await page.addStyleTag({ content: ".iv-open { animation-play-state: paused !important; }" });
  await page.getByRole("button", { name: "오프닝 건너뛰기" }).click();
  await expect(page.locator(".iv-open")).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.locator(".iv-open")).toBeHidden();
});

test("guests are told how their name shows before they answer", async ({ page }) => {
  for (const [slug, notice] of [["jisoo-minjun", "이름이 초대장 참석자 명단에"], ["jibdeuli", "이름 첫 글자가 초대장 참여 인원에"]]) {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/i/${slug}`);
    await waitForHydration(page, ".share-pill button.primary");
    await page.locator(".share-pill button.primary").click();
    await expect(page.getByText(notice)).toBeVisible();
  }
});
