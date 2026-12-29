import type { Invitation, Section, SectionType, ThemeId } from "./types";
import type { SectionChoice } from "../custom-event";
import { romanticSample } from "./sample-romantic";
import { minimalSample } from "./sample-minimal";
import { cuteSample } from "./sample-cute";
import { editorialSample } from "./sample-editorial";
import { developerSample } from "./sample-developer";
import { battleSample, duelSample } from "./sample-battle";
import { timelineSamples } from "./sample-timeline";
import { gamingSamples } from "./sample-gaming";
import { weddingGraySample, weddingWhiteSample } from "./sample-wedding-modern";

/** Placeholder store until a real data layer exists. */
const samples: Record<string, Invitation> = {
  [romanticSample.slug]: romanticSample,
  [minimalSample.slug]: minimalSample,
  [cuteSample.slug]: cuteSample,
  [editorialSample.slug]: editorialSample,
  [developerSample.slug]: developerSample,
  [battleSample.slug]: battleSample,
  [duelSample.slug]: duelSample,
  ...Object.fromEntries(timelineSamples.map((s) => [s.slug, s])),
  ...Object.fromEntries(gamingSamples.map((s) => [s.slug, s])),
  // after romanticSample on purpose: a theme's example content comes from the first sample that has it
  [weddingWhiteSample.slug]: weddingWhiteSample,
  [weddingGraySample.slug]: weddingGraySample,
};

/** Invitations started from a template or a blank canvas have motion on; saved ones keep their choice. */
export const sampleInvitations: Record<string, Invitation> = Object.fromEntries(
  Object.entries(samples).map(([slug, s]) => [slug, { reveal: "fade-up", ...s }]),
);

/** Look up by slug; falls back to the romantic sample so any demo link renders.
 * Used by the editor for template/slug seeding (always wants *something*). */
export function getInvitation(slug: string): Invitation {
  return sampleInvitations[slug] ?? sampleInvitations[romanticSample.slug];
}

/** Strict lookup: a curated sample, or null. Used by the public viewer so an
 * unknown slug is a real 404 instead of silently showing the romantic sample. */
export function getSampleOrNull(slug: string): Invitation | null {
  return sampleInvitations[slug] ?? null;
}

/**
 * A blank invitation for the "new" flow — the standard section skeleton with
 * empty text, so a new invitation opens ready to fill (not pre-filled with a
 * sample). Cover keeps a neutral default photo so the hero isn't broken; RSVP
 * keeps the standard 참석/미정/불참 choices since those are functional, not text
 * the user has to delete.
 */
/** A single empty section of the given type, for the editor's "add section" picker. */
export function blankSection(type: SectionType): Section {
  const id = `${type}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case "cover":
      return { id, type, content: { image: "romantic_wedding", eyebrow: "", names: ["", ""], connector: "&", dateLabel: "" } };
    case "date":
      return { id, type, content: { eyebrow: "", title: [[""]] } };
    case "location":
      return { id, type, content: { eyebrow: "", title: [[""]], body: [""], mapButtons: [] } };
    case "gallery":
      return { id, type, content: { eyebrow: "", title: [[""]], images: [] } };
    case "schedule":
      return { id, type, content: { eyebrow: "", title: [[""]], items: [] } };
    case "rsvp":
      return { id, type, content: { eyebrow: "", title: [[""]], body: [""], options: ["참석", "미정", "불참"], defaultSelected: 0 } };
    case "ending":
      return { id, type, content: { signature: "", names: "" } };
    // --- theme-specific section types (blank shells; user fills the rows) ---
    case "details":
      return { id, type, content: { eyebrow: "", title: [[""]], info: [] } };
    case "timeline":
      return { id, type, content: { eyebrow: "", title: [[""]], items: [] } };
    case "menu":
      return { id, type, content: { eyebrow: "", title: [[""]], cards: [] } };
    case "checklist":
      return { id, type, content: { eyebrow: "", title: [[""]], items: [] } };
    case "cost":
      return { id, type, content: { eyebrow: "", title: [[""]], costEb: "", total: "", split: "" } };
    case "route":
      return { id, type, content: { eyebrow: "", title: [[""]], stops: [] } };
    case "dayPlan":
      return { id, type, content: { eyebrow: "", title: [[""]], days: [] } };
    case "quote":
      return { id, type, content: { text: [[""]] } };
    case "notice":
      return { id, type, content: { eyebrow: "", title: [[""]], items: [] } };
    case "versus":
      return { id, type, content: { eyebrow: "", title: [[""]], home: { flag: "", name: "", meta: "" }, away: { flag: "", name: "", meta: "" } } };
    case "matchInfo":
      return { id, type, content: { title: "", cells: [] } };
    case "countdown":
      return { id, type, content: { label: "", cells: [] } };
    case "rules":
      return { id, type, content: { title: "", rules: [] } };
    case "roster":
      return { id, type, content: { groups: [] } };
    case "accept":
      return { id, type, content: { title: [[""]], sub: "", accept: "참석", decline: "불참" } };
    case "gInfo":
      return { id, type, content: { eyebrow: "", title: [[""]], cells: [] } };
    case "lanes":
      return { id, type, content: { eyebrow: "", title: [[""]], players: [] } };
    case "tierChart":
      return { id, type, content: { eyebrow: "", title: [[""]], cols: [] } };
    case "champions":
      return { id, type, content: { eyebrow: "", title: [[""]], items: [] } };
    case "account":
      return { id, type, content: { eyebrow: "", title: [[""]], note: "", accounts: [] } };
    case "contact":
      return { id, type, content: { eyebrow: "", title: [[""]], note: "", people: [] } };
    case "transport":
      return { id, type, content: { eyebrow: "", title: [[""]], items: [] } };
    case "video":
      return { id, type, content: { eyebrow: "", title: [[""]], url: "" } };
    case "interview":
      return { id, type, content: { eyebrow: "", title: [[""]], items: [] } };
    case "family":
      return { id, type, content: { eyebrow: "", title: [[""]], sides: [] } };
    case "profile":
      return { id, type, content: { eyebrow: "", title: [[""]], people: [] } };
    case "dday":
      return { id, type, content: { eyebrow: "", title: [[""]] } };
    case "guestbook":
      return { id, type, content: { eyebrow: "", title: [[""]], note: "" } };
    case "attendees":
    case "guestPhotos":
      return { id, type, content: { eyebrow: "", title: [[""]], note: "" } };
    default:
      return { id, type: "message", content: { eyebrow: "", title: [[""]], body: [""] } };
  }
}

/** Optional modules any theme can use: without a sample of its own, a theme borrows another's example. */
const BORROWABLE: SectionType[] = ["menu", "cost", "notice"];

/** The first section of `type` across ALL of a theme's bundled samples (in registry order). Searching
 * only the first sample left types that another sample demonstrates (timeline cost/route/dayPlan,
 * gaming tierChart/champions) as empty shells when added from the editor. */
function exampleSource(type: SectionType, theme: ThemeId): Section | undefined {
  if (type === "family") return undefined; // never copy a sample's parents into someone's invitation
  for (const s of Object.values(sampleInvitations)) {
    if (s.theme !== theme) continue;
    const hit = s.sections.find((x) => x.type === type);
    if (hit) return hit;
  }
  if (!BORROWABLE.includes(type)) return undefined;
  return Object.values(sampleInvitations).flatMap((s) => s.sections).find((x) => x.type === type);
}

/** Sections no bundled sample shows carry their own example. Phone numbers stay empty: a made-up
 * number can be someone's real one. */
function ownExample(type: SectionType, theme: ThemeId, id: string): Section | undefined {
  if (type === "contact") {
    const sides = theme === "romantic" ? ["신랑", "신부"] : ["주최"];
    const people = sides.map((side) => ({ side, name: "", phone: "" }));
    return { id, type, content: { eyebrow: "Contact", title: [["연락하기"]], note: "궁금한 점은 편하게 연락해 주세요.", people } };
  }
  if (type === "video") return { id, type, content: { eyebrow: "Film", title: [["우리의 영상"]], url: "" } };
  if (type === "interview") {
    const items = [
      { q: "이 자리를 준비한 마음은?", a: "소중한 분들과 좋은 시간을 함께 나누고 싶었어요." },
      { q: "오시는 분들께 한마디", a: "편한 마음으로 와서 즐겁게 머물다 가세요." },
    ];
    return { id, type, content: { eyebrow: "Interview", title: [["인터뷰"]], items } };
  }
  if (type === "family") {
    const relations = theme === "romantic" ? ["아들", "딸"] : [""];
    return { id, type, content: { eyebrow: "", title: [[""]], sides: relations.map((relation) => ({ father: "", mother: "", relation, name: "" })) } };
  }
  if (type === "profile") {
    const roles = theme === "romantic" ? ["신랑", "신부"] : ["주인공"];
    return { id, type, content: { eyebrow: "About", title: [["소개"]], people: roles.map((role) => ({ role, name: "", intro: "" })) } };
  }
  if (type === "guestPhotos") {
    return { id, type, content: { eyebrow: "Snap", title: [["하객 사진"]], note: "직접 찍은 사진을 보내 주세요. 소중히 간직할게요." } };
  }
  if (type === "transport") {
    const items = [
      { icon: "ic-pin", t: "지하철", d: "2호선 ○○역 3번 출구에서 걸어서 5분" },
      { icon: "ic-pin", t: "버스", d: "○○정류장에서 내리면 바로 앞이에요" },
      { icon: "ic-car", t: "주차", d: "건물 지하 주차장, 2시간 무료" },
    ];
    return { id, type, content: { eyebrow: "Directions", title: [["교통 · 주차"]], items } };
  }
}

/**
 * A section pre-filled with the theme's example content — cloned from a sample section of that theme and
 * type (with a fresh id), so an added or blank-canvas section shows theme-appropriate examples instead
 * of empty fields. Falls back to an empty shell when no sample of the theme has that type.
 */
export function exampleSection(type: SectionType, theme: ThemeId): Section {
  const src = exampleSource(type, theme);
  // Someone else's photos would be worse than none, so a borrowed gallery is just its heading.
  if (!src && type === "gallery") return { ...blankSection(type), content: { eyebrow: "Gallery", title: [["사진"]], images: [] } } as Section;
  const id = `${type}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  if (!src) return ownExample(type, theme, id) ?? blankSection(type);
  return { ...structuredClone(src), id } as Section;
}

/** A sensible starter section flow per theme (only types that theme actually renders). */
const THEME_DEFAULT_SECTIONS: Record<ThemeId, SectionType[]> = {
  romantic: ["cover", "message", "date", "location", "gallery", "schedule", "rsvp", "ending"],
  minimal: ["cover", "message", "date", "location", "gallery", "rsvp", "ending"],
  cute: ["cover", "date", "location", "notice", "gallery", "rsvp", "ending"],
  editorial: ["cover", "message", "details", "location", "gallery", "rsvp", "ending"],
  timeline: ["cover", "details", "timeline", "location", "accept", "ending"],
  battle: ["cover", "versus", "matchInfo", "countdown", "location", "accept", "ending"],
  gaming: ["cover", "gInfo", "countdown", "lanes", "location", "accept", "ending"],
  developer: ["cover", "date", "location", "schedule", "rsvp", "ending"],
};
/** A theme-appropriate default cover photo (bundled asset id). */
const THEME_COVER: Record<ThemeId, string> = {
  romantic: "romantic_wedding",
  minimal: "minimal_birthday",
  cute: "cute_housewarming",
  editorial: "editorial_party",
  timeline: "timeline_gathering",
  battle: "battle_sports",
  gaming: "game_lol_rank",
  developer: "developer_terminal",
};

/** The section types each "필요한 섹션" choice stands for: unchecked → they leave the theme's set. */
const CHOICE_TYPES: Record<SectionChoice, SectionType[]> = {
  time: ["date", "schedule", "timeline", "countdown"],
  place: ["location"],
  menu: ["menu"],
  cost: ["cost"],
  attend: ["rsvp", "accept"],
  roster: ["roster", "attendees"],
  gallery: ["gallery"],
  rules: ["rules", "notice"],
};

/** The theme's section set, trimmed and extended to the custom-event choices. */
function chosenTypes(theme: ThemeId, wanted: string[]): SectionType[] {
  const dropped = Object.entries(CHOICE_TYPES).flatMap(([choice, types]) => (wanted.includes(choice) ? [] : types));
  const types = THEME_DEFAULT_SECTIONS[theme].filter((t) => !dropped.includes(t));
  // What to add when a checked choice has nothing in the set. time/place/attend are in every theme's own set.
  const extra: Partial<Record<SectionChoice, SectionType>> = {
    menu: "menu",
    cost: "cost",
    gallery: "gallery",
    rules: theme === "battle" || theme === "gaming" ? "rules" : "notice",
    roster: theme === "battle" ? "roster" : "attendees",
  };
  for (const [choice, type] of Object.entries(extra) as [SectionChoice, SectionType][]) {
    if (!wanted.includes(choice) || types.some((t) => CHOICE_TYPES[choice].includes(t))) continue;
    // Modules sit before the RSVP, the attendee list after it; the ending always closes.
    const before = types.findIndex((t) => (choice === "roster" ? t === "ending" : t === "rsvp" || t === "accept" || t === "ending"));
    types.splice(before < 0 ? types.length : before, 0, type);
  }
  return types;
}

/**
 * A blank invitation for the "new" flow — the theme's natural section set with empty text,
 * so a new invitation opens ready to fill (not pre-filled with a sample) and matches the
 * chosen theme (its own sections + a theme-appropriate cover photo).
 */
export function blankInvitation(theme: ThemeId = "romantic", wanted?: string[]): Invitation {
  const safe = theme in THEME_DEFAULT_SECTIONS ? theme : "romantic";
  const types = wanted ? chosenTypes(safe, wanted) : THEME_DEFAULT_SECTIONS[safe];
  // Theme-appropriate example content (from the theme's sample) rather than empty fields.
  const sections = types.map((t) => exampleSection(t, theme));
  // Attendance unchecked (and no attendee list): drop the participant block too, it could never fill.
  if (wanted && !types.some((t) => t === "rsvp" || t === "accept" || t === "attendees")) {
    for (const s of sections) if (s.type === "details") delete s.content.party;
  }
  const cover = sections.find((s) => s.type === "cover");
  if (cover && cover.type === "cover") cover.content.image = THEME_COVER[theme] ?? "romantic_wedding";
  return { slug: "new", theme, shareCta: "참석 여부 전하기", reveal: "fade-up", sections };
}
