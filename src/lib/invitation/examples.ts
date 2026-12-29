import { coverShowsPhoto, locationShowsPhoto } from "../photo";
import { flattenText, getAtPath } from "./path";
import type { AccountContent, ChecklistContent, CoverContent, DayPlanContent, Invitation, Section, SectionType, ThemeId } from "./types";

/** Not worth a reminder: decoration, and `party` (the published page replaces it with real RSVP counts). */
const DECORATIVE = /^(eyebrow|brand|seal|connector|calendar|vsWord|costEb|party|pill)(\.|$)/;

/** The list each of these sections is made of: with only the heading left, the section is left out too. */
const ROWS: Partial<Record<SectionType, string>> = {
  champions: "items", contact: "people", details: "info", family: "sides", gInfo: "cells", interview: "items", lanes: "players",
  matchInfo: "cells", menu: "cards", notice: "items", profile: "people", roster: "groups", route: "stops", rules: "rules",
  schedule: "items", tierChart: "cols", timeline: "items", transport: "items",
};

export type ExampleReport = {
  /** What gets published: the invitation without the list items nobody touched. */
  data: Invitation;
  /** How many such items were removed. */
  dropped: number;
  /** The event time, while still the example's: countdowns, the calendar and "캘린더에 추가" all use it. */
  eventStart?: string;
  /** How many photos on the page are the example's. */
  photos: number;
  /** Values that will be published still reading as the example, per section, in page order. */
  left: { secId: string; type: SectionType; values: string[] }[];
  /** Example bank accounts left out; `gone` when none were left and the section went with them. */
  accounts?: { removed: number; gone: boolean };
  /** Sections left out whole because every row in them was still the example's. */
  removed?: SectionType[];
};

// a saved draft comes back from the database (jsonb) with its keys reordered
const canon = (v: unknown) =>
  JSON.stringify(v, (_, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x));

/** Is this list row one of the example's, word for word? Wherever it sits: deleting a row shifts the rest. */
export const exampleRow = (row: object, examples: object[] = []) => examples.some((e) => canon(e) === canon(row));

/** `items.2.title` → list `items`, row 2, field `title`; a trip day's list is `days.0.items`. */
const LIST_ROW = /^((?:days\.\d+\.)?.+?)\.(\d+)\.(.+)$/;

const listRow = (content: unknown, def: unknown, path: string) => {
  const m = path.match(LIST_ROW);
  return m && { row: getAtPath(content, `${m[1]}.${m[2]}`) as object, examples: (getAtPath(def, m[1]) ?? []) as object[], field: m[3] };
};

/** Is the text at `path` still the example's? The editor's gray hint and publishing both ask this.
 * Rows shift when one above is deleted, so an untouched row is found wherever it sits now, and so is a
 * sentence of it. Short values ("18:00", "1명") repeat from row to row, so those only count in place. */
export function isExampleText(content: unknown, def: unknown, path: string): boolean {
  const cur = flattenText(getAtPath(content, path));
  if (!cur) return false;
  if (flattenText(getAtPath(def, path)) === cur) return true;
  const at = listRow(content, def, path);
  return !!at && (exampleRow(at.row, at.examples) || (cur.length >= 8 && at.examples.some((e) => flattenText(getAtPath(e, at.field)) === cur)));
}

/** A checklist's rows are checkboxes and only one trip day is on screen, so the preview can't mark these
 * two field by field; their rows are compared here instead. Null when there is nothing to leave out. */
function dropExampleRows(sec: Section, def: Section["content"] | undefined) {
  if (!def) return null;
  let removed = 0;
  const own = <T extends object>(rows: T[], example: T[] = []) => {
    const kept = rows.filter((r) => !exampleRow(r, example));
    removed += rows.length - kept.length;
    return kept;
  };
  if (sec.type === "checklist") {
    const items = own(sec.content.items, (def as ChecklistContent).items);
    return removed ? { content: { ...sec.content, items }, removed, empty: !items.length } : null;
  }
  if (sec.type === "dayPlan") {
    // a day goes with its rows; one the creator emptied themselves stays
    const days = sec.content.days.flatMap((d, i) => {
      const items = own(d.items, (def as DayPlanContent).days[i]?.items);
      return items.length || !d.items.length ? [{ ...d, items }] : [];
    });
    return removed ? { content: { ...sec.content, days }, removed, empty: !days.length } : null;
  }
  return null;
}

/** The example bank rows read "000-0000-0000": a number of nothing but zeros is nobody's account. Account
 * rows have no data-edit markers, so they are judged by the number, which also covers a section added later
 * or a blank start. */
const exampleNumber = (n: string) => /^[\s-]*0[0\s-]*$/.test(n);

const bundled = (src?: string) => !!src && !/^https?:\/\//.test(src);

/** The example photos `sec` puts on the page. Gallery and venue photos can only be uploaded, so a bundled
 * one is the example's, even in a section added later. The cover offers bundled presets to pick from, so
 * there it also has to be the one the template came with. */
function examplePhotos(theme: ThemeId, sec: Section, def: Section["content"] | undefined): number {
  if (sec.type === "gallery") return sec.content.images.filter((im) => bundled(im.src)).length;
  if (sec.type === "location") return locationShowsPhoto(theme) && bundled(sec.content.photo) ? 1 : 0;
  if (sec.type !== "cover" || !coverShowsPhoto(theme, sec.content.layout)) return 0;
  return bundled(sec.content.image) && sec.content.image === (def as CoverContent | undefined)?.image ? 1 : 0;
}

const plain = (v: unknown): string => {
  if (typeof v === "string") return v;
  // Lines read with a space between them; the styled runs inside one line don't.
  if (Array.isArray(v)) return v.map(plain).join(v.some((x) => typeof x === "object" && !Array.isArray(x)) ? "" : " ");
  return (v as { text?: string } | null)?.text ?? "";
};

/**
 * Compare `inv` with the example it was seeded from. `paths` are each section's editable fields (the
 * preview's data-edit markers, the authoritative set); a field is untouched while it equals the example.
 * Whole untouched *items* of a list (badges, info rows, schedule steps…) are dropped rather than blanked,
 * so no empty cards ship; an item edited even partially is kept. Single values can't be dropped: they are
 * reported instead.
 */
export function splitExamples(inv: Invitation, defaults: Invitation | null, paths: Map<string, Set<string>>): ExampleReport {
  const report: ExampleReport = { data: inv, dropped: 0, photos: 0, left: [] };
  if (inv.eventStart && inv.eventStart === defaults?.eventStart) report.eventStart = inv.eventStart;
  const defBy = new Map(defaults?.sections.map((s) => [s.id, s.content]));
  const sections = inv.sections.flatMap((sec): Section[] => {
    const rows = sec.type === "account" ? sec.content.accounts : [];
    const real = rows.filter((a) => !exampleNumber(a.number));
    if (real.length < rows.length) {
      const before = report.accounts ?? { removed: 0, gone: false };
      report.accounts = { removed: before.removed + rows.length - real.length, gone: before.gone || !real.length };
      // the heading and note alone would promise accounts that aren't there
      if (!real.length) return [];
    }
    const def = defBy.get(sec.id);
    const trimmed = dropExampleRows(sec, def);
    if (trimmed) {
      report.dropped += trimmed.removed;
      if (trimmed.empty) {
        (report.removed ??= []).push(sec.type);
        return [];
      }
    }
    const byRow = sec.type === "checklist" ? "items." : sec.type === "dayPlan" ? "days." : null; // done above
    // nothing to compare text with in a section the example never had
    // (countdown cells are the unit labels under a live timer, never example rows)
    const own = def ? [...(paths.get(sec.id) ?? [])].filter((p) => sec.type !== "countdown" || !p.startsWith("cells.")) : [];
    const isPristine = (p: string) => isExampleText(sec.content, def, p);
    // already left out above, so not worth warning about
    const leftOut = (p: string) => {
      const at = byRow ? listRow(sec.content, def, p) : null;
      return !!at && exampleRow(at.row, at.examples);
    };
    const itemOf = (p: string) => p.match(/^([^.]+\.\d+)(?:\.|$)/)?.[1];
    const items = new Set(own.filter((p) => !byRow || !p.startsWith(byRow)).map(itemOf).filter((k): k is string => !!k));
    // a row goes only if nothing in it was touched, the fields only the panel edits (icon, photo) included
    const untouched = (key: string) => exampleRow(getAtPath(sec.content, key) as object, getAtPath(def, key.split(".")[0]) as object[]);
    const gone = new Set([...items].filter((key) => untouched(key) && own.filter((p) => itemOf(p) === key).every(isPristine)));

    let content = (trimmed?.content ?? sec.content) as Record<string, unknown>;
    if (real.length < rows.length) content = { ...content, accounts: real };
    for (const arr of new Set([...gone].map((key) => key.split(".")[0]))) {
      const cur = content[arr];
      if (!Array.isArray(cur)) continue;
      const kept = cur.filter((_, i) => !gone.has(`${arr}.${i}`));
      report.dropped += cur.length - kept.length;
      content = { ...content, [arr]: kept };
    }
    // emptied just now, and nothing else to show (real RSVP counts, a prize)
    const list = ROWS[sec.type];
    const size = (c: unknown) => (list ? (getAtPath(c, list) as unknown[] | undefined)?.length ?? 0 : 0);
    if (size(sec.content) && !size(content) && !content.party && !content.prize) {
      (report.removed ??= []).push(sec.type);
      return [];
    }

    const values = own
      .filter((p) => !DECORATIVE.test(p) && !gone.has(itemOf(p) ?? "") && !leftOut(p) && isPristine(p))
      .map((p) => plain(getAtPath(sec.content, p)).replace(/\s+/g, " ").trim())
      .filter(Boolean);
    // a number was filled in, but the example's bank or account holder stayed next to it
    const defRows = (def as AccountContent | undefined)?.accounts ?? [];
    rows.forEach((a, i) => {
      if (!real.includes(a)) return;
      if (a.bank.includes("○○")) values.push(a.bank);
      if (a.holder && a.holder === defRows[i]?.holder) values.push(a.holder);
    });
    const photos = examplePhotos(inv.theme, sec, def);
    report.photos += photos;
    if (photos) values.unshift(sec.type === "gallery" ? `예시 사진 ${photos}장` : "예시 사진"); // first: the line is cut off at the end
    if (values.length) report.left.push({ secId: sec.id, type: sec.type, values: [...new Set(values)] });
    return [content === sec.content ? sec : ({ ...sec, content } as Section)];
  });
  if (report.dropped || report.accounts) report.data = { ...inv, sections };
  return report;
}
