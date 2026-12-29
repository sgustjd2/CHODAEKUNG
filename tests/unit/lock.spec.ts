import { test, expect } from "@playwright/test";
import { hashPassword, lockToken, passwordMatches } from "@/lib/invitation/lock";
import { lockedMeta } from "@/lib/invitation/meta";
import { sampleInvitations } from "@/lib/invitation/samples";

test("only the password that was set matches, however the Korean was typed", () => {
  const stored = hashPassword("우리결혼 0515");
  expect(passwordMatches(" 우리결혼 0515 ", stored)).toBe(true);
  expect(passwordMatches("우리결혼 0515".normalize("NFD"), stored)).toBe(true);
  expect(passwordMatches("우리결혼 0516", stored)).toBe(false);
  expect(hashPassword("우리결혼 0515")).not.toBe(stored); // salted
});

test("a guest's cookie is for one invitation and one password", () => {
  const a = hashPassword("1234");
  expect(lockToken("one", a, "s")).toBe(lockToken("one", a, "s"));
  expect(lockToken("one", a, "s")).not.toBe(lockToken("two", a, "s"));
  expect(lockToken("one", a, "s")).not.toBe(lockToken("one", hashPassword("1234"), "s")); // set again = asked again
});

test("a locked link says nothing of what is inside", () => {
  const inv = structuredClone(sampleInvitations["jisoo-minjun"]);
  expect(JSON.stringify(lockedMeta(inv))).not.toContain("지수");
  expect(lockedMeta(inv).image).toBe("");
  inv.share = { title: "청첩장이 도착했어요" };
  expect(lockedMeta(inv).title).toBe("청첩장이 도착했어요");
});
