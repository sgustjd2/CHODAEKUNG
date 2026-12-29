import type { Invitation } from "./types";

/** When an invitation closes to guests, relative to the event day. */
export const CLOSE_CHOICES: { value: NonNullable<Invitation["closeAfterDays"]>; label: string }[] = [
  { value: 0, label: "행사일이 지나면" },
  { value: 3, label: "행사 3일 뒤" },
  { value: 7, label: "행사 7일 뒤" },
  { value: 30, label: "행사 30일 뒤" },
  { value: "never", label: "마감하지 않음" },
];

/** Closed from the midnight (Korea time) that ends the event day, plus `closeAfterDays`. No date → open. */
export function isClosed(inv: Pick<Invitation, "eventStart" | "closeAfterDays">, now = Date.now()): boolean {
  if (inv.closeAfterDays === "never" || !inv.eventStart) return false;
  const eventDay = Date.parse(`${inv.eventStart.slice(0, 10)}T00:00:00+09:00`); // unreadable → NaN → open
  return now >= eventDay + (1 + (inv.closeAfterDays ?? 0)) * 86_400_000;
}
