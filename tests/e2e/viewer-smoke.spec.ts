import { test, expect, type Page } from "@playwright/test";
import { blankInvitation, getInvitation } from "@/lib/invitation/samples";

/**
 * Public invitation viewer (/i/<slug>) — the share-driven page guests actually see. With no backend
 * configured, `/i/<slug>` renders the bundled theme samples (getSampleOrNull), so this exercises the
 * real viewer across themes without a DB: it renders, the sticky share pill + RSVP CTA are present,
 * and the RSVP modal opens and is interactive. Submitting needs a DB, so we don't submit here.
 */

// One curated sample per theme family (light + dark, simple + complex).
const SAMPLES = [
  { slug: "jisoo-minjun", theme: "romantic" },
  { slug: "cozy-home", theme: "cute" },
  { slug: "after-hours", theme: "editorial" },
  { slug: "jogi-battle", theme: "battle" },
  { slug: "lol-rank", theme: "gaming" },
];

/** Collect real JS errors, ignoring blocked/absent network resources (external fonts/CDN, which
 * fail closed in the sandbox but resolve in CI). */
function trackJsErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (/ERR_NAME_NOT_RESOLVED|Failed to load resource|net::ERR/i.test(t)) return;
    errors.push(`console: ${t}`);
  });
  return errors;
}

for (const s of SAMPLES) {
  test(`published viewer renders — ${s.theme} (${s.slug})`, async ({ page }) => {
    const errors = trackJsErrors(page);
    // domcontentloaded (not networkidle): the live roster/guestbook poll, so the network never idles.
    await page.goto(`/i/${s.slug}`, { waitUntil: "domcontentloaded" });

    const iv = page.locator(`.iv.t-${s.theme}`).first();
    await expect(iv).toBeVisible(); // correct theme rendered
    await expect(iv).toContainText(/\S/); // with real content
    await expect(page.locator(".share-pill .primary")).toBeVisible(); // sticky RSVP CTA

    expect(errors, `runtime errors:\n${errors.join("\n")}`).toEqual([]);
  });
}

test("RSVP modal opens and is interactive", async ({ page }) => {
  await page.goto("/i/jisoo-minjun", { waitUntil: "domcontentloaded" });

  await page.locator(".share-pill .primary").click();
  const modal = page.locator(".rsvp-modal");
  await expect(modal).toBeVisible();
  await expect(modal.locator('input[autocomplete="name"]')).toBeVisible();

  // selecting a response option reflects in aria-pressed
  const opts = modal.locator(".rsvp-opt");
  await expect(opts.first()).toBeVisible();
  await opts.nth(1).click();
  await expect(opts.nth(1)).toHaveAttribute("aria-pressed", "true");

  await modal.locator(".rsvp-modal-close").click();
  await expect(modal).toBeHidden();
});

test("no attendance section → the share bar has no RSVP button", async ({ page }) => {
  const draft = { ...blankInvitation("romantic", ["time", "place"]), slug: "no-rsvp" };
  await page.addInitScript((v) => localStorage.setItem("chodaekung:editor:v1:no-rsvp", v), JSON.stringify({ draft }));
  await page.goto("/preview?slug=no-rsvp", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".share-pill button").first()).toBeVisible(); // 카톡 · 링크 stay
  await expect(page.locator(".share-pill .primary")).toHaveCount(0);
});

test("date cards count down to the event, and drop the countdown after it", async ({ page }) => {
  // cozy-home starts 2027-04-04 15:00, jisoo-minjun 05-15 12:00, dev-meetup 04-11 19:00
  await page.clock.setFixedTime(new Date("2027-04-01T09:00:00"));
  await page.goto("/i/cozy-home");
  await expect(page.locator(".c-date-pill .en")).toHaveText("D-3");
  await expect(page.locator(".c-countdown .n")).toHaveText(["03", "06", "00"]);
  // jisoo-minjun also has a D-day section: one countdown, not the same numbers twice
  await page.goto("/i/jisoo-minjun");
  await expect(page.locator(".dday-n")).toHaveText(["44", "03", "00", "00"]);
  await expect(page.locator(".iv-countdown")).toHaveCount(0);
  const noDday = structuredClone(getInvitation("jisoo-minjun"));
  noDday.slug = "no-dday";
  noDday.sections = noDday.sections.filter((s) => s.type !== "dday");
  await page.addInitScript((v) => localStorage.setItem("chodaekung:editor:v1:no-dday", v), JSON.stringify({ draft: noDday }));
  await page.goto("/preview?slug=no-dday");
  await expect(page.locator(".iv-countdown .n")).toHaveText(["44", "03", "00", "00"]);
  await page.goto("/i/dev-meetup");
  await expect(page.locator(".d-sec-head .badge", { hasText: "D-" })).toHaveText("D-10");

  await page.clock.setFixedTime(new Date("2027-06-01T09:00:00"));
  await page.goto("/i/cozy-home");
  await expect(page.locator(".share-pill")).toBeVisible();
  await expect(page.locator(".c-date-pill, .c-countdown")).toHaveCount(0);
});

test("the month card follows the event date", async ({ page }) => {
  for (const [slug, eventStart] of [["moved", "2027-09-04T11:00"], ["undated", undefined]] as const) {
    const draft = { ...structuredClone(getInvitation("jisoo-minjun")), slug, eventStart };
    await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [`chodaekung:editor:v1:${slug}`, JSON.stringify({ draft })]);
  }
  await page.goto("/preview?slug=moved", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".iv-cal-head")).toHaveText("Sep 2027");
  await expect(page.locator(".iv-cal-day.today")).toHaveText("4");
  await page.goto("/preview?slug=undated", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".share-pill")).toBeVisible();
  await expect(page.locator(".iv-calendar")).toHaveCount(0);
});
