import { test, expect } from "@playwright/test";
import { syncCoverDate } from "@/components/editor/editor-shared";
import { ownDates, syncEventDate } from "@/lib/invitation/event-date";
import { splitExamples } from "@/lib/invitation/examples";
import { getInvitation, sampleInvitations } from "@/lib/invitation/samples";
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

const texts = (inv: Invitation) =>
  Object.fromEntries(inv.sections.filter((s) => s.type === "cover" || s.type === "date" || s.type === "details").map((s) => [s.type, JSON.stringify(s.content)]));

test("changing 행사 일시 rewrites the date texts in each template's own style", () => {
  const wedding = syncEventDate(structuredClone(getInvitation("jisoo-minjun")), "2027-09-04T11:30");
  expect(texts(wedding).cover).toContain("2027 · 09 · 04 · SAT");
  expect(texts(wedding).date).toContain('"2027. 09. 04"');
  expect(texts(wedding).date).toContain('"11:30"');
  // twice in a row, and across a field left empty half way through typing
  const again = syncEventDate(syncEventDate(wedding, ""), "2027-10-10T18:00");
  expect(texts(again).cover).toContain("2027 · 10 · 10 · SUN");
  expect(texts(again).date).toContain("Sunday");

  const birthday = syncEventDate(structuredClone(getInvitation("appa-60")), "2027-09-04T11:00");
  expect(texts(birthday).cover).toContain("9월 4일 · 오전 11시");
  expect(texts(birthday).date).toContain('["09","04"]');
  expect(texts(birthday).date).toContain("토요일");

  // every template with an event time: nothing in the date fields still says the old date
  for (const inv of Object.values(sampleInvitations).filter((s) => s.eventStart)) {
    const [y, m, d] = inv.eventStart!.slice(0, 10).split("-");
    const after = Object.values(texts(syncCoverDate(syncEventDate(structuredClone(inv), "2029-11-21T08:07"), "2029-11-21T08:07"))).join(" ");
    for (const old of [`${y} · ${m} · ${d}`, `${y}. ${m}. ${d}`, `${y}-${m}-${d}`, `${+m}월 ${+d}일`]) expect(after, inv.slug).not.toContain(old);
  }
});

test("hand-written date texts are left alone", () => {
  const inv = structuredClone(getInvitation("jisoo-minjun"));
  const cover = inv.sections.find((s) => s.type === "cover")!;
  if (cover.type === "cover") cover.content.dateLabel = "5월의 어느 토요일";
  expect(texts(syncEventDate(inv, "2027-09-04T11:00")).cover).toContain("5월의 어느 토요일");
});

test("once the date is the creator's, its texts stop counting as the example", () => {
  const template = structuredClone(getInvitation("dev-meetup")); // 2027-04-11 is a Sunday
  const moved = syncEventDate(structuredClone(template), "2027-04-18T19:00"); // another Sunday, same time
  const paths = new Map(moved.sections.filter((s) => s.type === "date").map((s) => [s.id, new Set(["dataGrid.0.v", "dataGrid.1.v", "bigDate.0", "bigDate.1"])]));
  const report = splitExamples(moved, ownDates(template, moved), paths);
  expect(report.dropped).toBe(0); // "Sunday", "19:00" and the unchanged month are still correct
  expect(report.left.filter((x) => x.type === "date")).toEqual([]);
  expect(ownDates(template, template)).toBe(template);
});

const gift = () => structuredClone(sampleInvitations["wedding-white"]);
const rowsOf = (i: Invitation) => i.sections.find((s) => s.type === "account")?.content as { accounts: { number: string }[] } | undefined;

test("example bank accounts never ship, with or without a template to compare against", () => {
  const r = splitExamples(gift(), null, new Map());
  expect(r.accounts).toEqual({ removed: 2, gone: true });
  expect(rowsOf(r.data)).toBeUndefined(); // no heading promising accounts that aren't there
});

test("a filled account stays, its example neighbour goes, and a leftover example name is pointed out", () => {
  const mine = gift();
  rowsOf(mine)!.accounts[0].number = "110-234-567890";
  const r = splitExamples(mine, gift(), new Map());
  expect(r.accounts).toEqual({ removed: 1, gone: false });
  expect(rowsOf(r.data)!.accounts.map((a) => a.number)).toEqual(["110-234-567890"]);
  expect(r.left.find((x) => x.type === "account")?.values).toEqual(["○○은행", "김민준"]);
});

test("a number with zeros in it is a real account", () => {
  const mine = gift();
  for (const a of rowsOf(mine)!.accounts) a.number = "100-000-0001";
  expect(splitExamples(mine, null, new Map()).accounts).toBeUndefined();
});

const trip = () => structuredClone(sampleInvitations["yangyang-mt"]);
const contentOf = <T,>(i: Invitation, type: string) => i.sections.find((s) => s.type === type)?.content as T;
type Rows = { items: { text?: string; title?: string }[] };

test("untouched checklist and trip-day rows drop out, on screen or not", () => {
  const r = splitExamples(trip(), trip(), new Map());
  expect(r.removed).toEqual(expect.arrayContaining(["checklist", "dayPlan"]));
  expect(r.data.sections.map((s) => s.type)).not.toEqual(expect.arrayContaining(["checklist"]));
  expect(r.data.sections.map((s) => s.type)).not.toContain("dayPlan");
});

test("a rewritten checklist row and a rewritten later-day row stay", () => {
  const mine = trip();
  contentOf<Rows>(mine, "checklist").items[1].text = "우산";
  contentOf<{ days: Rows[] }>(mine, "dayPlan").days[1].items[0].title = "내가 고친 일정";
  const r = splitExamples(mine, trip(), new Map());
  expect(contentOf<Rows>(r.data, "checklist").items.map((x) => x.text)).toEqual(["우산"]);
  expect(contentOf<{ days: Rows[] }>(r.data, "dayPlan").days.map((d) => d.items.map((x) => x.title))).toEqual([["내가 고친 일정"]]);
  expect(r.removed).toBeUndefined();
});

test("example rows are still recognised after a reload reorders keys, and after a row is deleted", () => {
  const mine = trip();
  const list = contentOf<{ items: object[] }>(mine, "checklist");
  list.items = list.items.slice(1).map((row) => Object.fromEntries(Object.entries(row).reverse()));
  expect(splitExamples(mine, trip(), new Map()).removed).toContain("checklist");
});

const withTimeline = () => structuredClone(Object.values(sampleInvitations).find((i) => i.sections.some((s) => s.type === "timeline"))!);
type Stop = { time: string; title: string; desc: string };
const stops = (i: Invitation) => contentOf<{ items: Stop[] }>(i, "timeline").items;
/** The markers the preview puts on a list's rows. */
const marked = (i: Invitation, type: string, list: string, rows: number) =>
  new Map([[i.sections.find((s) => s.type === type)!.id, new Set(Array.from({ length: rows }, (_, n) => ["time", "title", "desc"].map((f) => `${list}.${n}.${f}`)).flat())]]);

test("deleting a row doesn't publish the example rows below it", () => {
  const mine = withTimeline();
  stops(mine).splice(0, 1);
  const r = splitExamples(mine, withTimeline(), marked(mine, "timeline", "items", stops(mine).length));
  expect(r.data.sections.map((s) => s.type)).not.toContain("timeline"); // no rows left: the heading goes too
  expect(r.removed).toContain("timeline");
});

test("a shifted row that was partly rewritten stays, and its leftover sentence is warned about", () => {
  const mine = withTimeline();
  stops(mine).splice(0, 1);
  const [row] = stops(mine);
  row.title = "내가 고친 제목";
  row.time = stops(withTimeline())[3].time; // a short value another example row also has isn't "the example"
  const r = splitExamples(mine, withTimeline(), marked(mine, "timeline", "items", stops(mine).length));
  expect(stops(r.data).map((x) => x.title)).toEqual(["내가 고친 제목"]);
  const warned = r.left.find((x) => x.type === "timeline")!.values;
  expect(warned).toEqual([row.desc]);
});

test("a partly rewritten trip-day row is still warned about", () => {
  const mine = trip();
  const day = contentOf<{ days: { items: Stop[] }[] }>(mine, "dayPlan").days[0].items;
  day[1].title = "내가 고친 일정";
  const r = splitExamples(mine, trip(), marked(mine, "dayPlan", "days.0.items", day.length));
  const warned = r.left.find((x) => x.type === "dayPlan")!.values;
  expect(warned).toContain(day[1].desc);
  expect(warned).not.toContain(day[0].desc); // that row is left out
});

test("a list the creator emptied themselves keeps its section", () => {
  const mine = withTimeline();
  stops(mine).length = 0;
  const r = splitExamples(mine, withTimeline(), new Map());
  expect(r.data.sections.map((s) => s.type)).toContain("timeline");
});

/** Markers for one field of each row of a list. */
const markRows = (i: Invitation, type: string, list: string, field: string, rows: number) =>
  new Map([[i.sections.find((s) => s.type === type)!.id, new Set(Array.from({ length: rows }, (_, n) => `${list}.${n}.${field}`))]]);
const withType = (type: string) => structuredClone(Object.values(sampleInvitations).find((i) => i.sections.some((s) => s.type === type))!);

test("untouched countdown unit labels are not example rows", () => {
  const mine = withType("countdown");
  const { cells } = contentOf<{ cells: object[] }>(mine, "countdown");
  const r = splitExamples(mine, withType("countdown"), markRows(mine, "countdown", "cells", "l", cells.length));
  expect(contentOf<{ cells: object[] }>(r.data, "countdown").cells).toHaveLength(cells.length);
});

test("a row changed only in the panel (a champion's icon) stays", () => {
  const mine = withType("champions");
  const { items } = contentOf<{ items: { icon: string }[] }>(mine, "champions");
  items[1].icon = "🐉";
  const r = splitExamples(mine, withType("champions"), markRows(mine, "champions", "items", "lane", items.length));
  expect(contentOf<{ items: { icon: string }[] }>(r.data, "champions").items.map((x) => x.icon)).toEqual(["🐉"]);
});
