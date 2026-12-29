import { test, expect } from "@playwright/test";
import { isClosed } from "@/lib/invitation/closing";

const at = (iso: string) => Date.parse(iso);

test("closes at the midnight (KST) that ends the event day, plus the chosen days", () => {
  const inv = { eventStart: "2027-05-15T12:00" };
  expect(isClosed(inv, at("2027-05-15T23:59:00+09:00"))).toBe(false); // still the wedding day
  expect(isClosed(inv, at("2027-05-16T00:00:00+09:00"))).toBe(true);
  const week = { ...inv, closeAfterDays: 7 };
  expect(isClosed(week, at("2027-05-22T23:59:00+09:00"))).toBe(false);
  expect(isClosed(week, at("2027-05-23T00:00:00+09:00"))).toBe(true);
});

test("stays open with no date, an unreadable date, or when the creator said never", () => {
  const later = at("2100-01-01T00:00:00+09:00");
  expect(isClosed({}, later)).toBe(false);
  expect(isClosed({ eventStart: "soon" }, later)).toBe(false);
  expect(isClosed({ eventStart: "2027-05-15T12:00", closeAfterDays: "never" }, later)).toBe(false);
});
