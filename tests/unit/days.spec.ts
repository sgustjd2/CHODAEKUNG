import { test, expect } from "@playwright/test";
import { daysSince } from "../../src/lib/invitation/days";

test("day 1 is the start date, turning over at Korean midnight", () => {
  const justBeforeMidnightKst = Date.parse("2026-03-01T14:59:00Z");
  expect(daysSince("2026-03-01", justBeforeMidnightKst)).toBe(1);
  expect(daysSince("2026-03-01", justBeforeMidnightKst + 60_000)).toBe(2);
  for (const bad of [undefined, "", "어제", "2026-13-40", "2027-01-01"]) expect(daysSince(bad, justBeforeMidnightKst), String(bad)).toBeNull();
});
