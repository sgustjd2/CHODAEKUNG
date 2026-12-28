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
  expect(splitExamples(mine, null, paths)).toEqual({ data: mine, dropped: 0, left: [] });
  const changed = inv("우리 메뉴", "a");
  const defaults = inv("메뉴", "b");
  const s = defaults.sections[0];
  if (s.type === "menu") s.content = { ...s.content, eyebrow: "Menu", cards: [] };
  expect(splitExamples(changed, defaults, paths)).toEqual({ data: changed, dropped: 0, left: [] });
});
