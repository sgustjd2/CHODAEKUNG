import { test, expect } from "@playwright/test";
import { guestName, withGuest } from "../../src/lib/invitation/guest";

test("a guest's name survives the link and stays after the #", () => {
  const url = withGuest("https://x.test/i/a", " 김 서연 & 가족 ");
  expect(url.startsWith("https://x.test/i/a#to=")).toBe(true);
  expect(guestName(new URL(url).hash)).toBe("김 서연 & 가족");
  expect(withGuest("https://x.test/i/a", "  ")).toBe("https://x.test/i/a");
  expect(guestName("")).toBe("");
  expect(guestName("#to=%E0%A4%A")).not.toContain("undefined"); // a broken escape must not throw
  expect(guestName(`#to=${"가".repeat(50)}`)).toHaveLength(20);
});
