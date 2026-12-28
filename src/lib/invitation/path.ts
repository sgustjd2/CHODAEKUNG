import type { Line } from "./types";

/** Flatten a rich Line (string | Run[]) to plain text. */
export function lineToText(line: unknown): string {
  if (typeof line === "string") return line;
  if (Array.isArray(line)) return line.map((r) => (typeof r === "string" ? r : (r as { text?: string })?.text ?? "")).join("");
  return "";
}

/** Read a value at a dot-path (numeric segments index arrays). */
export function getAtPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((cur, key) => (cur == null ? undefined : (cur as Record<string, unknown>)[key]), obj);
}

/** Flatten any inline-editable leaf value (string, Line[], or string[]) to comparable plain text. */
export function flattenText(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return (v as (string | Line)[]).map(lineToText).join("\n");
  return "";
}

/** Immutably set a value at a dot-path, cloning each container along the way (numeric segment → array
 * index, else object key). Used by inline editing to write nested fields (badges.0.label, info.2.v,
 * party.countLabel, items.0.title) without mutating the previous draft. */
export function setAtPath<T extends Record<string, unknown>>(root: T, path: string, value: unknown): T {
  const parts = path.split(".");
  const clone = (v: unknown): Record<string, unknown> | unknown[] => (Array.isArray(v) ? [...v] : { ...(v as Record<string, unknown> | undefined) });
  const out = clone(root) as Record<string, unknown>;
  let cur: Record<string, unknown> | unknown[] = out;
  for (let i = 0; i < parts.length - 1; i++) {
    const key: string | number = /^\d+$/.test(parts[i]) ? Number(parts[i]) : parts[i];
    const child = clone((cur as Record<string, unknown>)[key as string]);
    (cur as Record<string, unknown>)[key as string] = child;
    cur = child;
  }
  const last = parts[parts.length - 1];
  (cur as Record<string, unknown>)[/^\d+$/.test(last) ? Number(last) : last] = value;
  return out as T;
}
