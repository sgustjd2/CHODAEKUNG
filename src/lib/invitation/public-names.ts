import type { Invitation } from "./types";

type Shown = Pick<Invitation, "sections">;

/** How a 참석 answer's name shows to other visitors: a roster section prints it, a party block only its initial. */
export function publicNameMode(inv: Shown): "full" | "initial" | undefined {
  if (inv.sections.some((s) => s.type === "attendees")) return "full";
  if (inv.sections.some((s) => s.type === "details" && s.content.party)) return "initial";
}

/** The only form of the names the server may hand to a visitor. One entry per person either way. */
export function publicNames(inv: Shown, names: string[]): string[] {
  const mode = publicNameMode(inv);
  if (mode === "full") return names;
  return mode === "initial" ? names.map((n) => Array.from(n)[0]) : [];
}
