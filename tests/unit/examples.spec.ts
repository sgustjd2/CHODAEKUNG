import { test, expect } from "@playwright/test";
import { splitExamples } from "@/lib/invitation/examples";
import type { Invitation } from "@/lib/invitation/types";

/** Untouched template examples at publish time: list items drop out, single values are reported. */

const inv = (title: string, meta: string): Invitation => ({
  slug: "new",
  theme: "timeline",
  shareCta: "x",
  sections: [
    {
      id: "menu",
      type: "menu",
      content: {
        eyebrow: "Menu",
        title: [["준비한 ", { text: title, em: true }]],
        cards: [
          { cat: "A", count: "1", heading: "그대로", items: [] },
          { cat: "B", count: "2", heading: "예시", items: [{ name: "파스타", meta }] },
        ],
      },
    },
  ],
});
const paths = new Map([["menu", new Set(["eyebrow", "title", "cards.0.cat", "cards.0.heading", "cards.1.heading", "cards.1.items.0.meta"])]]);

test("an untouched item is dropped, a partly edited one is kept and its old values reported", () => {
  const r = splitExamples(inv("메뉴", "직접 고친 값"), inv("메뉴", "예시 값"), paths);
  expect(r.dropped).toBe(1);
  const menu = r.data.sections[0];
  expect(menu.type === "menu" && menu.content.cards.map((c) => c.heading)).toEqual(["예시"]);
  // the eyebrow is decoration; the dropped card's values don't ship, so neither is listed
  expect(r.left).toEqual([{ secId: "menu", type: "menu", values: ["준비한 메뉴", "예시"] }]);
});

test("edited everywhere, or not seeded from an example → nothing to report", () => {
  const mine = inv("우리 메뉴", "a");
  expect(splitExamples(mine, null, paths)).toEqual({ data: mine, dropped: 0, photos: 0, left: [] });
  const changed = inv("우리 메뉴", "a");
  const defaults = inv("메뉴", "b");
  const s = defaults.sections[0];
  if (s.type === "menu") s.content = { ...s.content, eyebrow: "Menu", cards: [] };
  expect(splitExamples(changed, defaults, paths)).toEqual({ data: changed, dropped: 0, photos: 0, left: [] });
});

const withPhotos = (theme: Invitation["theme"], cover: string): Invitation => ({
  slug: "new",
  theme,
  shareCta: "x",
  sections: [
    { id: "cover", type: "cover", content: { image: cover, eyebrow: "", dateLabel: "" } },
    { id: "loc", type: "location", content: { eyebrow: "", title: [], body: [], photo: "cute_housewarming", mapButtons: [] } },
    { id: "gal", type: "gallery", content: { eyebrow: "", title: [], images: [{ src: "hero_flatlay" }, { src: "https://x.test/mine.jpg" }] } },
  ],
});
const found = (inv: Invitation, defaults: Invitation | null) => splitExamples(inv, defaults, new Map()).left.map((x) => [x.secId, ...x.values]);

test("example photos are reported where the page shows them", () => {
  const template = withPhotos("romantic", "romantic_wedding");
  // the romantic venue draws no photo
  expect(found(template, template)).toEqual([["cover", "예시 사진"], ["gal", "예시 사진 1장"]]);
  // another preset was picked, or an own photo uploaded
  expect(found(withPhotos("romantic", "hero_flatlay"), template)).toEqual([["gal", "예시 사진 1장"]]);
  expect(found(withPhotos("romantic", "https://x.test/me.jpg"), template)).toEqual([["gal", "예시 사진 1장"]]);
  // cute: text cover, venue photo shown. No baseline needed for gallery and venue.
  expect(found(withPhotos("cute", "romantic_wedding"), null)).toEqual([["loc", "예시 사진"], ["gal", "예시 사진 1장"]]);
});

test("the event time is reported while it is still the template's", () => {
  const at = (eventStart?: string): Invitation => ({ slug: "new", theme: "romantic", shareCta: "x", eventStart, sections: [] });
  const template = at("2027-05-15T12:00");
  expect(splitExamples(at("2027-05-15T12:00"), template, new Map()).eventStart).toBe("2027-05-15T12:00");
  expect(splitExamples(at("2027-09-04T11:00"), template, new Map()).eventStart).toBeUndefined();
  expect(splitExamples(at("2027-05-15T12:00"), null, new Map()).eventStart).toBeUndefined();
});
