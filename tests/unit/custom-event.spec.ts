import { test, expect } from "@playwright/test";
import { blankInvitation } from "@/lib/invitation/samples";
import { themeRegistry } from "@/components/viewer/section-registry";
import { SECTION_CHOICES, type SectionChoice } from "@/lib/custom-event";
import { collectsRsvp } from "@/lib/invitation/rsvp-open";
import type { SectionType, ThemeId } from "@/lib/invitation/types";

/** The "필요한 섹션" checkboxes of the custom-event modal → the blank invitation's sections. */

const THEMES: ThemeId[] = ["romantic", "minimal", "cute", "editorial", "timeline", "battle", "gaming", "developer"];
const ALL = SECTION_CHOICES.map((c) => c.id);
const PRESENT_AS: Record<SectionChoice, SectionType[]> = {
  time: ["date", "details", "matchInfo", "gInfo", "schedule", "timeline"],
  place: ["location"],
  menu: ["menu"],
  cost: ["cost"],
  attend: ["rsvp", "accept"],
  roster: ["roster", "attendees"],
  gallery: ["gallery"],
  rules: ["rules", "notice"],
};
const types = (theme: ThemeId, wanted?: string[]) => blankInvitation(theme, wanted).sections.map((s) => s.type);

test("every checked choice ends up in the invitation, on every theme, and the theme can render it", () => {
  for (const theme of THEMES) {
    const got = types(theme, ALL);
    for (const choice of ALL) expect(got.some((t) => PRESENT_AS[choice].includes(t)), `${theme}: ${choice}`).toBe(true);
    for (const t of got) expect(themeRegistry[theme]![t], `${theme} renders ${t}`).toBeTruthy();
    expect([got[0], got.at(-1)]).toEqual(["cover", "ending"]);
    expect(new Set(got).size, `${theme}: no section twice`).toBe(got.length);
  }
});

test("unchecked choices leave the set; without choices the theme's set is unchanged", () => {
  expect(types("romantic", [])).toEqual(["cover", "message", "ending"]);
  expect(types("cute", ["time", "place", "attend"])).toEqual(["cover", "date", "location", "rsvp", "ending"]);
  expect(types("romantic")).toEqual(["cover", "message", "date", "location", "gallery", "schedule", "rsvp", "ending"]);
});

test("without an attendance section nothing collects RSVPs, so the share bar drops its button", () => {
  for (const theme of THEMES) {
    expect(collectsRsvp(blankInvitation(theme, ["time", "place"]).sections), theme).toBe(false);
    expect(collectsRsvp(blankInvitation(theme, ["attend"]).sections), theme).toBe(true);
    expect(collectsRsvp(blankInvitation(theme).sections), theme).toBe(true);
  }
  expect(collectsRsvp(blankInvitation("timeline").sections.filter((s) => s.type === "details")), "participant block").toBe(true);
});
