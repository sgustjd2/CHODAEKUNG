import { coverShowsPhoto, locationShowsPhoto } from "../photo";
import { flattenText, getAtPath } from "./path";
import type { AccountContent, CoverContent, Invitation, Section, SectionType, ThemeId } from "./types";

/** Not worth a reminder: decoration, and `party` (the published page replaces it with real RSVP counts). */
const DECORATIVE = /^(eyebrow|brand|seal|connector|calendar|vsWord|costEb|party|pill)(\.|$)/;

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
};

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
    // nothing to compare text with in a section the example never had
    const own = def ? [...(paths.get(sec.id) ?? [])] : [];
    const isPristine = (p: string) => {
      const d = flattenText(getAtPath(def, p));
      return d !== "" && flattenText(getAtPath(sec.content, p)) === d;
    };
    const itemOf = (p: string) => p.match(/^([^.]+\.\d+)(?:\.|$)/)?.[1];
    const items = new Set(own.map(itemOf).filter((k): k is string => !!k));
    const gone = new Set([...items].filter((key) => own.filter((p) => itemOf(p) === key).every(isPristine)));

    const values = own
      .filter((p) => !DECORATIVE.test(p) && !gone.has(itemOf(p) ?? "") && isPristine(p))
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

    let content = sec.content as Record<string, unknown>;
    if (real.length < rows.length) content = { ...content, accounts: real };
    for (const arr of new Set([...gone].map((key) => key.split(".")[0]))) {
      const cur = content[arr];
      if (!Array.isArray(cur)) continue;
      const kept = cur.filter((_, i) => !gone.has(`${arr}.${i}`));
      report.dropped += cur.length - kept.length;
      content = { ...content, [arr]: kept };
    }
    return [content === sec.content ? sec : ({ ...sec, content } as Section)];
  });
  if (report.dropped || report.accounts) report.data = { ...inv, sections };
  return report;
}
