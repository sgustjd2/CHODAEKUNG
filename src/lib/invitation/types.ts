/**
 * Structured invitation model (CLAUDE.md §7.1/§7.3).
 * An invitation is data — `sections[]` + theme — never authored HTML.
 * A section's `type` maps to one renderer per theme via the theme registry.
 *
 * Content carries semantic facts as a superset; each theme's renderer reads the
 * subset it presents (§7.1: same data, multiple views). Themes differ structurally
 * (romantic uses a calendar; minimal uses a data grid), so renderers are per-theme.
 */

export type Run = { text: string; em?: boolean };
/** One line of rich text: a plain string, or a sequence of strings/runs. */
export type Line = string | (string | Run)[];

export type ThemeId =
  | "romantic"
  | "minimal"
  | "cute"
  | "editorial"
  | "developer"
  | "battle"
  | "timeline"
  | "gaming";

/** Cover arrangement. `theme` (default) uses each theme's own cover renderer;
 * the rest use a shared, theme-tokenized GenericCover in the named layout. */
export type CoverLayout = "theme" | "photo-bottom" | "photo-center" | "split" | "text" | "frame";

export type CoverContent = {
  image: string;
  eyebrow: string;
  /** Cover layout variant (undefined = theme default). */
  layout?: CoverLayout;
  /** Couple/stacked names, rendered with `connector` between (romantic). */
  names?: string[];
  connector?: string;
  /** Single title, or stacked title lines (minimal). */
  title?: string;
  titleLines?: Line[];
  subtitle?: string;
  dateLabel?: string;
  seal?: string;
  brand?: string;
  /** Swiss-grid header corners (minimal). */
  headerLeft?: string;
  headerRight?: string;
  /** Multi-line header corner, e.g. battle date tag. */
  headerRightLines?: string[];
  /** Multi-line subtitle (timeline). */
  subtitleLines?: string[];
  /** Pill badges under the cover (timeline). */
  badges?: { label: string; icon?: string; variant?: "wax" | "sage" | "sky" | "gold" }[];
  /** Cover gradient variant (timeline: housewarming/flash/mt). */
  bg?: "hw" | "fl" | "mt";
  /** CSS filter for the cover photo (gaming scenario tints). */
  imgFilter?: string;
  /** Black-and-white or sepia cover photo. Absent = as taken. */
  tone?: "mono" | "sepia";
  /** Mascot sprite id shown on the cover (cute: momo-party). */
  mascot?: string;
  /** Split cover footer (editorial): left serif label + right latin meta. */
  coverSub?: { l: string; r: string };
  /** Command author for `$ moi --invite --from=X` (developer). */
  from?: string;
  /** JSON summary rows (developer); `t` colors the value. */
  json?: { k: string; v: string; t?: "str" | "num" | "bool" | "date" }[];
};

export type MessageContent = {
  eyebrow: string;
  flourish?: string;
  title: Line[];
  body: Line[];
  /** Magazine section number, e.g. "01" (editorial). */
  num?: string;
  /** Drop-cap first character (editorial). */
  dropCap?: string;
  /** Render body as two columns (editorial). */
  twoCol?: boolean;
};

export type CalendarDay = { n: number; dim?: boolean; today?: boolean };
export type CalendarData = { monthLabel: Line; weekdays: string[]; days: CalendarDay[] };
export type Countdown = { days: number; hrs: number; min: number; sec: number };
export type DateContent = {
  eyebrow: string;
  title: Line[];
  calendar?: CalendarData;
  countdown?: Countdown;
  /** Big two-part date, e.g. ["06","15"] → 06.15 (minimal). */
  bigDate?: [string, string];
  /** Editorial key/value grid (minimal); `en` renders in the latin/numeric face. */
  dataGrid?: { k: string; en?: string; v?: string }[];
  /** Dark date pill (cute). The "D-n" shown is computed from eventStart; `text` is the label after it. */
  pill?: { en: string; text: string };
  /** Sub-label under the big date (developer: "SUN · 19:00 KST"). */
  subLabel?: string;
  tint?: boolean;
};

export type LocationContent = {
  eyebrow: string;
  title: Line[];
  body: Line[];
  flourishIcon?: string;
  mapButtons: { label: string; primary?: boolean }[];
  /** Cover/detail photo shown above the address (cute). */
  photo?: string;
  /** Structured address block (cute): title line + detail line. */
  address?: { t: string; a: string };
  /** Magazine section number (editorial). */
  num?: string;
  /** Photo caption strip (editorial): left + right. */
  photoCap?: { l: string; r: string };
  /** Key/value output rows (developer): venue/addr/floor/lat/lng. */
  rows?: Kv[];
  tint?: boolean;
};

/** How a gallery lays its photos out; "theme" (default) is each theme's own arrangement. */
export type GalleryLayout = "theme" | "grid" | "three" | "masonry" | "slide" | "stack";

export type GalleryContent = {
  layout?: GalleryLayout;
  eyebrow: string;
  title: Line[];
  images: { src: string; tall?: boolean }[];
  /** Magazine section number (editorial). */
  num?: string;
  /** Gallery caption strip (editorial): left + right. */
  caption?: { l: string; r: string };
};

export type ScheduleContent = {
  eyebrow: string;
  title: Line[];
  items: { time: string; title: string; desc: string; duration?: string }[];
};

export type RsvpContent = {
  eyebrow: string;
  title: Line[];
  body: Line[];
  options: string[];
  /** Parallel sub-labels for each option (minimal: Attend/Maybe/Decline). */
  optionSubs?: string[];
  defaultSelected?: number;
  /** Magazine section number (editorial). */
  num?: string;
  /** Title inside the dark RSVP box, e.g. "Will you join us?" (editorial). */
  innerTitle?: Line[];
  /** Seats progress bar (developer): filled of total. */
  progress?: { filled: number; total: number };
  tint?: boolean;
};

export type EndingContent = {
  flourish?: string;
  signature?: string;
  names?: string;
  /** Oversized closing word(s), e.g. THANK YOU. (minimal). */
  huge?: Line[];
  below?: string;
  /** Rotated stamp label, e.g. "Challenge Sealed" (battle). */
  stamp?: string;
  /** Signature with emphasis (timeline: accent word). */
  signatureLines?: Line[];
  /** Magazine colophon lines under the oversized closing (editorial). */
  colophon?: Line[];
};

/* ---- Timeline / schedule-sharing section content ---- */
export type TimelineItem = {
  time: string;
  unit?: string;
  title: string;
  desc: string;
  tags?: { label: string; variant?: "sage" | "sky" | "gold" }[];
  state?: "done" | "now";
};
export type Kv = { k: string; v: string; u?: string };
export type DetailsContent = {
  eyebrow: string;
  title: Line[];
  tint?: boolean;
  /** Magazine section number (editorial). */
  num?: string;
  info: Kv[];
  party?: { avatars: { label: string; tone?: number }[]; more?: string; countLabel: string; countSub: string };
};
export type TimelineSectionContent = { eyebrow: string; title: Line[]; tint?: boolean; items: TimelineItem[] };
export type MenuContent = {
  eyebrow: string;
  title: Line[];
  tint?: boolean;
  cards: { cat: string; count: string; heading: string; items: { name: string; meta: string }[] }[];
};
export type ChecklistContent = {
  eyebrow: string;
  title: Line[];
  tint?: boolean;
  items: { text: string; owner: string; checked?: boolean }[];
};
export type CostContent = {
  eyebrow: string;
  title: Line[];
  tint?: boolean;
  costEb: string;
  total: string;
  split: Line;
  info?: Kv[];
};
export type RouteContent = {
  eyebrow: string;
  title: Line[];
  tint?: boolean;
  stops: { icon: string; title: string; meta: string; time: string; accent?: boolean }[];
};
export type DayPlanContent = {
  eyebrow: string;
  title: Line[];
  tint?: boolean;
  days: { label: string; en: string; items: TimelineItem[] }[];
};

/* ---- Editorial (magazine party) section content ---- */
export type QuoteContent = { text: Line[] };

/* ---- Cute (housewarming/birthday/baby) section content ---- */
export type NoticeContent = {
  eyebrow: string;
  title: Line[];
  items: { icon: string; tone?: "ink" | "rose" | "sage" | "lav"; t: string; d: string }[];
};

/* ---- Gaming (LoL party) section content ---- */
export type GInfoContent = { eyebrow: string; title: Line[]; cells: Kv[] };
export type Lane = "top" | "jgl" | "mid" | "adc" | "sup";
export type LanesContent = {
  eyebrow: string;
  title: Line[];
  players: { lane: Lane; laneLabel: string; name: string; summoner: string; tier: string; tierClass?: string; open?: boolean }[];
};
export type TierChartContent = { eyebrow: string; title: Line[]; cols: { t: string; n: string }[] };
export type ChampionsContent = { eyebrow: string; title: Line[]; items: { icon: string; lane: string; picked?: boolean }[] };

/* ---- Battle / competitive section content ---- */
export type Team = {
  flag: string;
  name: string;
  meta: string;
  record?: { w: string; d: string; l: string };
};
export type VersusContent = { eyebrow: string; title: Line[]; home: Team; away: Team; vsWord?: string };
/** Editorial 2×2 match info; each value is unitized parts (`u` = small suffix face). */
export type MatchInfoContent = { title: string; cells: { k: string; v: { t: string; u?: boolean }[] }[] };
export type CountdownContent = {
  label: string;
  cells: { n: string; l: string; warn?: boolean }[];
  /** Optional section header (gaming wraps countdown in a titled section). */
  eyebrow?: string;
  title?: Line[];
};
export type RulesContent = {
  title: string;
  rules: { t: string; d: string }[];
  prize?: { eb: string; name: string; sub: string };
  /** Optional titled-section header (gaming). */
  eyebrow?: string;
  titleLine?: Line[];
};
export type RosterContent = {
  groups: { title: string; players: { num: string; name: string; role: string; badge?: string }[] }[];
};
export type AcceptContent = { title: Line[]; sub: string; accept: string; decline: string };

/** Live D-Day countdown to the invitation's eventStart (target injected by the viewer). */
export type DdayContent = { eyebrow?: string; title?: Line[] };

/** 방명록 header — messages themselves live in the DB (submitted by guests), not in the invitation. */
export type GuestbookContent = { eyebrow?: string; title?: Line[]; note?: string };

/** "하객 사진" — guests send photos from the page; only the creator sees them (never stored in the invitation). */
export type GuestPhotosContent = { eyebrow?: string; title?: Line[]; note?: string };

/** 참석자 roster header — names fill live from 참석 RSVPs (from the DB), not the invitation. */
export type AttendeesContent = { eyebrow?: string; title?: Line[]; note?: string };

/** "마음 전하기" — gift/congratulatory bank accounts with copy-to-clipboard (Korean invitations). */
export type AccountContent = {
  eyebrow?: string;
  title?: Line[];
  note?: string;
  accounts: { side?: string; bank: string; number: string; holder: string }[];
};

/** "연락하기" — call/text buttons. Anyone with the invitation link can read these numbers. */
export type ContactContent = {
  eyebrow?: string;
  title?: Line[];
  note?: string;
  people: { side?: string; name: string; phone: string }[];
};

/** A YouTube video. `url` is whatever the creator pasted; only a parsed video id is ever embedded. */
export type VideoContent = {
  eyebrow?: string;
  title?: Line[];
  url: string;
};

/** "인터뷰" — question and answer pairs. */
export type InterviewContent = {
  eyebrow?: string;
  title?: Line[];
  items: { q: string; a: string }[];
};

/** "혼주" — whose son or daughter each person is. A line shows once a parent is written in. */
export type FamilyContent = {
  eyebrow?: string;
  title?: Line[];
  sides: { father?: string; mother?: string; relation?: string; name: string }[];
};

/** "소개" — the people the invitation is about. `since` (YYYY-MM-DD) shows "함께한 지 N일". */
export type ProfileContent = {
  eyebrow?: string;
  title?: Line[];
  since?: string;
  people: { role?: string; name: string; intro?: string; photo?: string }[];
};

/** Per-text-field style override (on top of the theme). Keyed by the field's Editable `path`.
 * All fields optional; absent = inherit the theme. `size` is a font-size multiplier applied as `em`
 * (theme-relative, so it scales with each theme's base size); `font` is a FONTS registry id. */
export type TextStyle = { size?: number; color?: string; font?: string; bold?: boolean; italic?: boolean };

/** Per-section overrides (on top of the invitation-wide settings). Absent = inherit.
 * `text` maps an Editable field path (e.g. "eyebrow", "names.0") to its per-field style. */
export type SectionStyle = { accent?: string; bg?: string; text?: Record<string, TextStyle> };

export type SectionBody =
  | { id: string; type: "cover"; content: CoverContent }
  | { id: string; type: "message"; content: MessageContent }
  | { id: string; type: "date"; content: DateContent }
  | { id: string; type: "location"; content: LocationContent }
  | { id: string; type: "gallery"; content: GalleryContent }
  | { id: string; type: "schedule"; content: ScheduleContent }
  | { id: string; type: "rsvp"; content: RsvpContent }
  | { id: string; type: "versus"; content: VersusContent }
  | { id: string; type: "matchInfo"; content: MatchInfoContent }
  | { id: string; type: "countdown"; content: CountdownContent }
  | { id: string; type: "rules"; content: RulesContent }
  | { id: string; type: "roster"; content: RosterContent }
  | { id: string; type: "accept"; content: AcceptContent }
  | { id: string; type: "details"; content: DetailsContent }
  | { id: string; type: "timeline"; content: TimelineSectionContent }
  | { id: string; type: "menu"; content: MenuContent }
  | { id: string; type: "checklist"; content: ChecklistContent }
  | { id: string; type: "cost"; content: CostContent }
  | { id: string; type: "route"; content: RouteContent }
  | { id: string; type: "dayPlan"; content: DayPlanContent }
  | { id: string; type: "gInfo"; content: GInfoContent }
  | { id: string; type: "lanes"; content: LanesContent }
  | { id: string; type: "tierChart"; content: TierChartContent }
  | { id: string; type: "champions"; content: ChampionsContent }
  | { id: string; type: "notice"; content: NoticeContent }
  | { id: string; type: "quote"; content: QuoteContent }
  | { id: string; type: "account"; content: AccountContent }
  | { id: string; type: "contact"; content: ContactContent }
  | { id: string; type: "video"; content: VideoContent }
  | { id: string; type: "interview"; content: InterviewContent }
  | { id: string; type: "profile"; content: ProfileContent }
  | { id: string; type: "family"; content: FamilyContent }
  | { id: string; type: "transport"; content: NoticeContent }
  | { id: string; type: "dday"; content: DdayContent }
  | { id: string; type: "guestbook"; content: GuestbookContent }
  | { id: string; type: "attendees"; content: AttendeesContent }
  | { id: string; type: "guestPhotos"; content: GuestPhotosContent }
  | { id: string; type: "ending"; content: EndingContent };

/** A section plus its optional per-section style override (intersection distributes over the union,
 * so each variant keeps its discriminated `type`/`content` and gains an optional `style`). */
export type Section = SectionBody & { style?: SectionStyle };

export type SectionType = SectionBody["type"];

export type BgPattern = "paper" | "flower-s" | "flower-l" | "dots" | "stripe" | "check";
export type BgEffect = "sakura" | "snow" | "leaves" | "forsythia" | "gypsophila";

/** Section reveal-on-scroll animation for the public viewer (CLAUDE.md §4.4). */
export type RevealAnim = "none" | "fade" | "fade-up" | "slide" | "zoom" | "blur" | "scale";

/**
 * Theme-agnostic layout of the shared invitation frame (not per-theme section CSS).
 * `width` = the invitation column width on wide screens; `background` = the backdrop
 * framing it. Applied on the public/preview page (the mobile editor frame is full-bleed).
 */
export type LayoutConfig = {
  width?: "narrow" | "normal" | "wide";
  background?: "soft" | "solid" | "none";
};

export type Invitation = {
  slug: string;
  theme: ThemeId;
  /** Used for share/OG and the share-pill CTA. */
  shareCta: string;
  /** User-picked accent color (hex). Overrides the theme's primary --wax/--wax-deep across
   * every section on the published page and in the editor preview. Absent = theme default. */
  accent?: string;
  /** User-picked font family id (see FONTS registry). Overrides the Korean text font
   * (--font-ko/-serif/-display/-body) across the invitation. Absent = theme default (Pretendard). */
  font?: string;
  /** User-picked body text color (hex). Overrides --ink across sections. Absent = theme default. */
  textColor?: string;
  /** Global text-size multiplier (--iv-fs). Scales every font-size uniformly; layout/spacing
   * stay fixed. Absent/1 = default. */
  fontScale?: number;
  /** Global letter-spacing delta in em (--iv-ls), added to every tracking value so each theme's
   * relative spacing is preserved. Absent/0 = default. */
  letterSpacing?: number;
  /** Global line-height multiplier (--iv-lh), scaling every line-height so ratios are preserved.
   * Absent/1 = default. */
  lineHeight?: number;
  /** User-picked invitation page background color (hex) — overrides the theme's --iv-bg on the
   * card (behind the sections; the cover photo still covers its own area). Absent = theme default. */
  bgColor?: string;
  /** The title / description / photo of the link card (KakaoTalk, messages). Absent = derived from the content. */
  share?: { title?: string; description?: string; image?: string };
  /** Pattern drawn on the page behind the sections. Absent = plain. */
  pattern?: BgPattern;
  /** Petals / snow / leaves drifting over the invitation. Absent = none. */
  effect?: BgEffect;
  /** Keep the effect over the cover only. Absent = over the whole invitation. */
  effectScope?: "cover";
  /** Reveal animation played as each section scrolls into view (public page only). */
  reveal?: RevealAnim;
  /** Opening shown over the invitation when it is first opened. Off unless the creator turns it on. */
  opening?: "envelope" | "curtain";
  /** Shared-frame layout (width + backdrop); does not touch per-theme section styling. */
  layout?: LayoutConfig;
  /** Canonical event start for "add to calendar" — ISO `YYYY-MM-DD` (all-day) or `YYYY-MM-DDTHH:mm`.
   * Separate from the cover's decorative dateLabel, which is styled free text. */
  eventStart?: string;
  /** Days the published page stays open after the event day (see closing.ts). Absent = 0. */
  closeAfterDays?: number | "never";
  /** The event time the cover/date-card texts were last written for (editor bookkeeping). */
  dateTextFrom?: string;
  /** Monetization tier (per-invitation, one-time unlock). Absent/"free" = free tier.
   * SCAFFOLD: lives in data for now; when real payments land this must become a
   * server-authoritative flag (a DB column set by the payment webhook), not client data. */
  tier?: "free" | "premium";
  /** Attendee cap (number of people, guests included). When the attending headcount reaches this,
   * the invitation shows 마감 and blocks further 참석 responses. Absent = no limit. */
  capacity?: number;
  sections: Section[];
};
