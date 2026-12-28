import { flattenText, getAtPath, setAtPath } from "./path";
import { sampleInvitations } from "./samples";
import type { Invitation, Section } from "./types";

/** Keeps the date written on the cover and date card in step with 행사 일시, in the style each template
 * writes it. Only texts that still read as an automatic date are rewritten; anything hand-written stays. */

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Every way the templates write `iso`, in a fixed order so two dates line up entry by entry. */
function spellings(iso: string): string[] {
  const [date, time] = iso.split("T");
  const [y, mm, dd] = date.split("-");
  const day = WEEKDAYS[new Date(+y, +mm - 1, +dd).getDay()];
  const short = day.slice(0, 3);
  const out = [
    ...[" · ", ". ", ".", "-"].map((s) => [y, mm, dd].join(s)),
    `${mm}.${dd}`,
    `${+mm}월 ${+dd}일`,
    day,
    short,
    short.toUpperCase(),
    `${"일월화수목금토"[WEEKDAYS.indexOf(day)]}요일`,
  ];
  if (time) {
    const [h, m] = time.split(":").map(Number);
    const korean = `${((h + 11) % 12) + 1}시${m ? ` ${m}분` : ""}`;
    out.push(time.slice(0, 5), ...["오전", "낮", "오후", "저녁", "밤"].map((w) => `${w} ${korean}`));
  }
  return out;
}

/** `text` with every mention of date `from` rewritten as date `to`. */
export function restyleDate(text: string, from: string, to: string): string {
  if (from === to) return text;
  const a = spellings(from);
  const b = spellings(to);
  // the Korean time word follows the new hour, whichever one the template used
  const h = Number(to.split("T")[1]?.slice(0, 2));
  const word = h < 12 ? "오전" : h < 18 ? "오후" : "저녁";
  const swap = new Map(a.map((s, i) => [s, b[i]?.replace(/^(오전|낮|오후|저녁|밤) /, `${word} `) ?? s]));
  const bounded = (s: string) => {
    const t = s.replace(/[.]/g, "\\.");
    return /^[A-Za-z]/.test(s) ? `(?<![A-Za-z])${t}(?![A-Za-z])` : /^\d/.test(s) ? `(?<!\\d)${t}(?!\\d)` : t;
  };
  const pattern = new RegExp([...swap.keys()].sort((x, y) => y.length - x.length).map(bounded).join("|"), "g");
  return text.replace(pattern, (m) => swap.get(m) ?? m);
}

/** The leaf fields of a section that state the event date. */
function dateLeaves(sec: Section): string[] {
  const c = sec.content as Record<string, unknown>;
  const rows = (key: string, ...leaves: string[]) => ((c[key] as unknown[] | undefined) ?? []).flatMap((_, i) => leaves.map((l) => `${key}.${i}.${l}`));
  if (sec.type === "cover") return ["dateLabel", "subtitle", ...rows("json", "v"), ...rows("badges", "label")];
  if (sec.type === "date") return ["title", "bigDate.0", "bigDate.1", "subLabel", ...rows("dataGrid", "v", "en")];
  return sec.type === "details" ? rows("info", "v") : [];
}

/** A string or rich-text value with its date rewritten; `bigDate` holds a bare month and day. */
function restyleValue(value: unknown, path: string, from: string, to: string): unknown {
  const part = path === "bigDate.0" ? 1 : path === "bigDate.1" ? 2 : 0;
  if (part) return value === from.slice(0, 10).split("-")[part] ? to.slice(0, 10).split("-")[part] : value;
  if (typeof value === "string") return restyleDate(value, from, to);
  if (Array.isArray(value)) return value.map((v) => restyleValue(v, "", from, to));
  const run = value as { text?: string } | null | undefined;
  return run?.text ? { ...run, text: restyleDate(run.text, from, to) } : value;
}

/** Row indexes don't matter for matching; `bigDate`'s two positions do. */
const slot = (sec: Section, path: string) => `${sec.type}.${path.replace(/\.\d+\./, ".")}`;

/** How an automatic date reads, per field: the templates' own texts and the /new wizard's. */
let cached: Map<string, [value: unknown, from: string][]> | undefined;
function forms() {
  if (cached) return cached;
  cached = new Map();
  const add = (key: string, value: unknown, from: string) => cached!.set(key, [...(cached!.get(key) ?? []), [value, from]]);
  for (const s of Object.values(sampleInvitations)) {
    if (!s.eventStart) continue;
    for (const sec of s.sections)
      for (const path of dateLeaves(sec)) {
        const value = getAtPath(sec.content, path);
        // keep only texts that really state the date (a probe date no template uses changes them)
        if (value && flattenText(restyleValue(value, path, s.eventStart, "1999-12-01T04:41")) !== flattenText(value)) add(slot(sec, path), value, s.eventStart);
      }
  }
  const at = "2027-05-15T12:00";
  for (const key of ["cover.dateLabel", "cover.badges.label"]) add(key, "2027.05.15 · 12:00", at);
  add("date.dataGrid.en", "05.15", at);
  return cached;
}

/** Set 행사 일시 and carry it into the date texts. `dateTextFrom` remembers what they say, so clearing
 * the field half way through typing doesn't strand them. */
export function syncEventDate(inv: Invitation, next?: string): Invitation {
  if (!next?.includes("T")) return { ...inv, eventStart: next }; // no time to write: leave the texts alone
  const known = [inv.dateTextFrom, inv.eventStart];
  const sections = inv.sections.map((sec) => {
    let content = sec.content as Record<string, unknown>;
    for (const path of dateLeaves(sec)) {
      const value = getAtPath(sec.content, path);
      const text = flattenText(value);
      if (!text) continue;
      for (const [form, from] of forms().get(slot(sec, path)) ?? []) {
        const prev = [...known, from].find((p) => p?.includes("T") && flattenText(restyleValue(form, path, from, p)) === text);
        if (!prev) continue;
        content = setAtPath(content, path, restyleValue(value, path, prev, next));
        break;
      }
    }
    return content === sec.content ? sec : ({ ...sec, content } as Section);
  });
  return { ...inv, sections, eventStart: next, dateTextFrom: next };
}

/** The example baseline once the creator has set their own date: the date texts are theirs now, even where
 * the new date happens to spell one the same way (same weekday or month), so they aren't grayed or dropped. */
export function ownDates(defaults: Invitation | null, inv: Invitation): Invitation | null {
  if (!defaults || !inv.dateTextFrom || inv.dateTextFrom === defaults.eventStart) return defaults;
  const sections = defaults.sections.map((sec) => {
    let content = sec.content as Record<string, unknown>;
    for (const path of dateLeaves(sec)) {
      const text = flattenText(getAtPath(sec.content, path));
      if (text && forms().get(slot(sec, path))?.some(([form]) => flattenText(form) === text)) content = setAtPath(content, path, "");
    }
    return content === sec.content ? sec : ({ ...sec, content } as Section);
  });
  return { ...defaults, sections };
}
