import { flattenText, getAtPath } from "./path";
import type { Invitation, Section, SectionType } from "./types";

/** Not worth a reminder: decoration, and `party` (the published page replaces it with real RSVP counts). */
const DECORATIVE = /^(eyebrow|brand|seal|connector|calendar|vsWord|costEb|party)(\.|$)/;

export type ExampleReport = {
  /** What gets published: the invitation without the list items nobody touched. */
  data: Invitation;
  /** How many such items were removed. */
  dropped: number;
  /** Values that will be published still reading as the example, per section, in page order. */
  left: { secId: string; type: SectionType; values: string[] }[];
};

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
  const report: ExampleReport = { data: inv, dropped: 0, left: [] };
  if (!defaults) return report;
  const defBy = new Map(defaults.sections.map((s) => [s.id, s.content]));
  const sections = inv.sections.map((sec) => {
    const def = defBy.get(sec.id);
    const own = [...(paths.get(sec.id) ?? [])];
    if (!def || own.length === 0) return sec;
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
    if (values.length) report.left.push({ secId: sec.id, type: sec.type, values: [...new Set(values)] });

    let content = sec.content as Record<string, unknown>;
    for (const arr of new Set([...gone].map((key) => key.split(".")[0]))) {
      const cur = content[arr];
      if (!Array.isArray(cur)) continue;
      const kept = cur.filter((_, i) => !gone.has(`${arr}.${i}`));
      report.dropped += cur.length - kept.length;
      content = { ...content, [arr]: kept };
    }
    return content === sec.content ? sec : ({ ...sec, content } as Section);
  });
  if (report.dropped) report.data = { ...inv, sections };
  return report;
}
