# Implementation Log

Use this only for material decisions, discrepancies, or migrations. Do not log routine code edits.

### 2026-09-05 — Project scaffold + Landing (first slice)

- Scope: Bootstrapped the app and implemented the Landing page as the first vertical slice
  (foundation: tokens → primitives → screen).
- PRD reference: §1, §11 (design system), §19 (landing), §22 (stack).
- Genspark/design reference: `design/02_landing.html`, `design/assets/tokens.css`, `design/README.md`.
- Decisions:
  - Stack from create-next-app latest: **Next 16 App Router, React 19, Tailwind v4, TS** (README/PRD
    recommended Next 14+; used current stable). npm (pnpm not installed).
  - **tokens.css reused directly** as the design system (imported in `globals.css`), rather than
    re-expressing every token in a Tailwind theme. Tailwind kept for utilities/future shadcn; its
    preflight is layered so unlayered tokens.css wins on overlap.
  - Fonts (Pretendard via jsDelivr, Manrope + DM Mono via Google) loaded with `@import url()` at the
    top of `globals.css`; removed the same imports from the bundled `src/app/tokens.css` because the
    bundler inlines it mid-file and remote @imports there are a CSS parse error (500). Design
    `design/assets/tokens.css` left pristine.
  - SVG sprite + photos copied to `public/assets/`; referenced via `/assets/...`. External
    `<use href="/assets/moi-symbols.svg#id">` works (sprite + all photos serve 200).
  - Landing built as a **Server Component** (no client JS needed; FAQ uses native `<details>`).
    Page-specific CSS ported to `src/app/landing.css` (scoped under `.landing`); shared bits are the
    Button/Logo/Seal/Icon primitives + tokens.css classes.
  - Used plain `<img>` for placeholder photos (eslint-disabled) — swap to `next/image` + real upload
    pipeline later (PRD §13).
- Deviation: create-next-app clobbered our `CLAUDE.md` with a `@AGENTS.md` pointer and added
  `AGENTS.md`/`README.md`; restored `CLAUDE.md` from git and removed the scaffold files.
- Verified: `tsc --noEmit` clean; dev server `GET / 200`; hero/templates render with correct
  pastel tokens, Pretendard, logo lockup, wax seal, float cards.
- Follow-up required: yes — `next/image` migration; wrap remaining base classes as primitives;
  next screens (gallery/wizard/editor/viewers); decide `design_handoff_chodaekung.zip` tracking.

### 2026-09-05 — Template Gallery (screen 03)

- Scope: Implemented `/templates` — 8 category sections (35 template cards), quick-nav,
  search/sort, custom-event banner + modal, bottom CTA.
- PRD reference: §9 (template system / event categories), §1 (scope).
- Genspark/design reference: `design/03_template_gallery.html`.
- Decisions:
  - **Page-CSS scoping**: landing.css and templates.css are each wrapped under a root class
    (`.landing` / `.gallery`) via CSS nesting to stop global class collisions (`.nav`, `.head`)
    across routes — Next App Router retains visited routes' global CSS. Verified nesting compiles
    (Lightning CSS) incl. nested `@media`.
  - Server/client split: page + cards structure render on the server; only interactive pieces are
    client components (`TemplateCard` fav toggle, `CategoryNav` scroll-spy, `CustomEvent` modal).
  - Custom-event "이 이벤트로 시작" and bottom CTA route to `/new?event=…` (wizard, screen 05,
    not built yet — links 404 until then).
- Verified: `tsc` clean; 8 sections / 35 cards / 8 nav pills render; head-title 60px/800; icons
  from sprite; modal opens with reactive mood toggle + live AI preview (opacity→1, ink heading).
- Follow-up required: yes — build wizard (`/new`) so gallery CTAs resolve.

### 2026-09-05 — New Invitation Wizard (screen 05)

- Scope: Implemented `/new` — 4-step wizard (event type → basic info → template → ready),
  34-event grid, custom-event panel, dynamic completion summary.
- PRD reference: §6.1/§6.2 (creation + quick mode), §9 (categories/templates).
- Genspark/design reference: `design/05_new_invitation_wizard.html`.
- Decisions:
  - Single client component `NewInvitationWizard` holds all wizard state; page CSS scoped under
    `.wizard` (nesting), consistent with landing/gallery convention.
  - Step-2 basic-info inputs are controlled so Step-4 summary reflects real values; event + template
    selections also feed the summary.
  - **`?event=` prefill**: `useSearchParams()` returned empty at effect time under Next 16 even
    though `location.search` had the param, so read `window.location.search` in a mount effect
    instead. This also removed the `<Suspense>` requirement. Verified prefill selects the custom
    card, opens the panel, and fills the name (gallery → wizard flow now works end-to-end).
  - Finish → `/editor` and top-bar close/logo → `/` (editor/dashboard screens not built yet).
- Verified: `tsc` clean; 34 cards, stepper done/active states correct, step nav + scroll,
  custom panel icon/mood/preview reactive, summary dynamic.
- Follow-up required: yes — build editor (`/editor`, screen 06) and dashboard (`/dashboard`, 04).

### 2026-09-05 — Invitation viewer + section renderer (screen 10, Romantic)

- Scope: Established the structured invitation model + section-renderer registry, and implemented
  the Romantic Wedding viewer at `/i/[slug]`.
- PRD reference: §7 (section system), §7.2/§7.3 (viewer separation + registry), §10 (page modes), §11.3.
- Genspark/design reference: `design/10_viewer_romantic.html`.
- Decisions:
  - The mockup's phone frame + info panel + theme-tokens table are **design presentation** ("not
    shown to end users"); the product is the invitation itself. Built the real full-screen,
    mobile-first viewer (centered mobile column on desktop, ambient bg), dropping the fake status bar
    and its scroll-color logic.
  - Architecture (CLAUDE.md §7.3): `Invitation = sections[] + theme` (structured data, rich text as
    `Line`/`Run`, never HTML) → `sectionRegistry[type]` → renderer → themed via CSS under
    `.iv.t-<theme>`. 8 renderers (cover/message/date/location/gallery/schedule/rsvp/ending); only
    `rsvp` is a client island (selection). Viewer + sections are otherwise server components.
  - Theme look lives entirely under `.iv.t-romantic`; adding a viewer theme = new `.iv.t-<id>` block
    reusing the same renderers (structurally-different themes like battle/gaming may add section types later).
  - Countdown/calendar are static demo values (target date is in the past vs. today) — wire real
    computation with the data layer.
- Verified: `tsc` clean; `/i/jisoo-minjun` renders 8 sections in order from data; computed styles
  correct (cover 700px+photo, calendar today=wax, tint sections, schedule/signature accents,
  rsvp default-selected); share pill 3 buttons.
- Follow-up required: yes — Story/Magazine modes; remaining 7 viewer themes; real data layer +
  countdown; Kakao/link share wiring on the pill.

### 2026-09-05 — Minimal viewer (screen 11) + theme-registry refactor

- Scope: Implemented the Minimal Birthday viewer at `/i/appa-60` and generalized the viewer to
  support multiple structurally-different themes.
- PRD reference: §7.3 (registry), §9/§11.3. Genspark: `design/11_viewer_minimal.html`.
- **Finding / decision:** viewers are NOT token recolors — minimal has a different cover (swiss grid),
  numbered section headers, a data grid instead of calendar/countdown, a 3-col schedule, asymmetric
  gallery, block RSVP, and a "THANK YOU." ending. So the registry moved from `type → renderer` to
  `theme → (type → renderer)`; each theme ships its own renderer set under `sections/<theme>/*` and
  its own `.iv.t-<theme>` CSS. Section content stays a semantic superset (added cover header/title
  lines/subtitle, date bigDate/dataGrid, schedule duration, rsvp optionSubs, ending huge/below) so
  one invitation's data can feed any theme (§7.1). `InvitationViewer` now passes section `index`
  (minimal uses it for 01–06 numbering).
- Verified: `tsc` clean; `/i/appa-60` renders t-minimal (swiss cover, 06.15 big date, 4-cell grid,
  01–06 numbered sections, block RSVP default-selected, THANK YOU.); `/i/jisoo-minjun` romantic
  unchanged (regression pass: couple, 49 calendar cells, 8 sections).
- Follow-up required: yes — 6 remaining themes (cute/editorial/developer/battle/timeline/gaming);
  battle/timeline/gaming add new section types (versus matchup, roster, schedule tabs).

### 2026-09-05 — Battle viewer (screen 15) + section-type expansion

- Scope: Implemented the Battle / 도전장 viewer at `/i/jogi-battle` (dark, dramatic, competitive).
- PRD reference: §7.3; product's differentiated "versus battle" invites. Genspark: `design/15_viewer_battle.html`.
- Decisions:
  - Battle needed 6 **new section types** — `versus` (home/away matchup with W/D/L), `matchInfo`
    (editorial 2×2 info grid), `countdown` (dark cells), `rules` (numbered + prize box), `roster`
    (home/away player groups), `accept` (accept/decline CTA = battle's RSVP) — plus battle-specific
    cover/location/ending. Added to the `Section` union + content types.
  - `ThemeSet` is now `Partial<{ [type]: Renderer }>` — a theme renders only the section types it
    supports; `InvitationViewer` skips a type with no renderer for the active theme. This is the
    clean way to let themes diverge structurally while sharing the model + registry.
  - Battle renderers in `sections/battle/*` output `ivb-*` classes styled under `.iv.t-battle`
    (dark `.iv-doc`, dark ambient); reuses the shared fixed share pill (dark override).
- Verified: `tsc` clean; `/i/jogi-battle` renders 9 sections (VS 2 teams, 4 info cells, 4 countdown,
  4 rules, 7 roster players, accept/decline, stamp ending); dark doc, home flag + title accent = wax.
  Regression: romantic (8 sections, calendar) and minimal unaffected by the Partial/guard change.
- Follow-up required: yes — cute/editorial/developer viewers; timeline/gaming (scenario tabs) add
  more section types; real RSVP/accept submission + countdown; Kakao/link share.

### 2026-09-05 — Timeline viewer (screen 16) — 집들이 · 번개 · MT

- Scope: Implemented the Timeline / 일정 공유형 theme + all 3 scenarios as separate invitations
  (`/i/jibdeuli`, `/i/beongae`, `/i/yangyang-mt`). Largest viewer so far.
- PRD reference: §7 modules (timeline/menu/itinerary/roster), §9. Genspark: `design/16_viewer_timeline.html`.
- Decisions:
  - The design's scenario tabs are a presentation device; in-product each scenario is its own
    invitation of the `timeline` theme (3 samples), so no scenario switcher ships.
  - Added 7 section types — `details` (info grid + party avatars), `timeline` (done/now states +
    tags), `menu` (category cards), `checklist` (client toggle), `cost` (split card + info grid),
    `route` (MT stops), `dayPlan` (client day tabs, reuses the timeline list) — reusing
    `cover`/`location`/`accept`(as CTA)/`ending` with a few added optional cover/ending fields.
  - Shared helpers `TlSection` and `TimelineList` keep the modules DRY (dayPlan reuses TimelineList).
- Verified: `tsc` clean. jibdeuli: 8 sections, hw gradient cover, 6 timeline items, 3 menu cards,
  4 checklist, party avatars. yangyang-mt: route (4 stops) + day tabs switch (Day 2 → 새벽 낚시),
  cost. beongae: cost split bold. All three `t-timeline`.
- Follow-up required: yes — remaining viewers (cute/editorial/developer/gaming); real
  submission/persistence; countdown/day computation from dates.

### 2026-09-05 — Desktop editor (screen 06), first cut

- Scope: Implemented `/editor` — the 3-column authoring shell with a live preview.
- PRD reference: §7.2 (editor/viewer separation), §8.1 (desktop editor). Genspark: `design/06_editor_desktop.html`.
- Decisions:
  - **Center preview renders the real `<InvitationViewer contained>`** over the editor's `draft`
    invitation, instead of porting the mockup's inline preview markup — editing data or theme
    re-renders through the same section registry (§7.2/§7.3). Added a `contained` prop to the viewer
    (fills the device box, hides the fixed share pill).
  - Section list is fully interactive: select (highlight), hide (editor-local Set → filtered from
    preview), duplicate, delete, add (appends a message section), and HTML5 drag-reorder.
  - Inspector Content edits cover/message/location (like the mockup's fixed groups) and writes
    immutably into the draft → live preview. Rich `title` edits fall back to plain text (emphasis
    lost) for now. Style tab: theme preset (Romantic/Minimal live re-theme — both support the same 8
    section types; Editorial/Cute disabled), accent color via inline `--wax` override, cover-bg
    swap. Layout/Animation are faithful stubs.
  - This closes the create flow: landing → gallery → wizard → **editor** → viewer (wizard's
    finish → `/editor` no longer 404s). Publish (`/publish`) still pending.
- Verified: `tsc` clean; `/editor` renders 3 columns + 8 sections; typing Cover eyebrow updates the
  live preview; switching theme Romantic→Minimal re-renders the same data (`.iv t-minimal`).
- Follow-up required: yes — per-section-type Content editors bound to selection; real Layout/
  Animation wiring; mobile editor (07); persistence + autosave.

### 2026-09-05 — Publish & Share dialog (screen 08)

- Scope: Implemented the publish/share modal, opened from the editor's "발행 · 공유" button.
- PRD reference: §15 (share), §17 (visibility). Genspark: `design/08_publish_share.html`.
- Decisions:
  - Built as a `PublishDialog` client component opened from the editor (the real flow) rather than a
    standalone route. Styles live in `editor.css` under a `.pub-overlay` scope.
  - OG / Kakao / QR previews are data-driven from the invitation (cover image, editor title, derived
    date+location subtitle, slug). Visibility radios (Draft/Unlisted/Public) with state.
  - Wired copy-link (`navigator.clipboard`) and OS share (`navigator.share` with copy fallback);
    Kakao (needs SDK) and QR download are stubs for now.
  - Closes the core loop: create → edit → **publish/share** → view. `/publish` route intentionally
    not created (dialog is the product surface).
- Verified: `tsc` clean; dialog opens from editor, renders visibility + OG card (title/desc/url from
  data) + share grid; platform tabs (OG/Kakao/QR) and visibility select work; screenshot confirms
  full render. (`getComputedStyle().opacity` reads 0 mid-transition via the tool but the modal is
  visibly open — measurement artifact, not a bug.)
- Follow-up required: yes — Kakao JS SDK + real OG route/metadata; QR PNG generation; persist
  chosen visibility.

### 2026-09-05 — Dashboard (screen 04)

- Scope: Implemented `/dashboard` — sidebar + management home (stats, filters, invitation cards).
- PRD reference: §18 (dashboard). Genspark: `design/04_dashboard.html`.
- Decisions:
  - `DashboardClient` (client) holds tab + search state. Cards are a mock array; preview links to
    `/i/[slug]` where a real sample viewer exists (jisoo-minjun/appa-60/jibdeuli/jogi-battle), edit
    to `/editor`. Stat totals are static demo aggregates; tab counts are computed from the cards.
  - Sidebar nav: 템플릿 → `/templates`, 새 초대장 → `/new`, rest are stubs; scoped CSS under `.dash`.
- Verified: `tsc` clean; sidebar + 4 stats (1 featured) + 6 cards + empty card render; status tabs
  filter (Draft → 2) and title search (생신 → 1) work.
- Follow-up required: yes — list view toggle, real data/counts, per-card ⋯ menu actions.

### 2026-09-05 — RSVP dashboard (screen 09)

- Scope: Implemented `/rsvp` — response stats, charts, and a filterable guest table.
- PRD reference: §16 (RSVP). Genspark: `design/09_rsvp_dashboard.html`.
- Decisions:
  - `RsvpClient` (client): 4 stat cards + progress bars, line-trend + donut charts (inline SVG,
    static demo), and a response table (9 mock rows) with chip filter (전체/참석/불참/미정/신랑측/
    신부측), name search, and **working CSV export** (Blob download, UTF-8 BOM for Excel Korean).
  - Chip counts are the full-dataset demo numbers (table is a page of 247); table filters the 9
    sample rows. Closes the RSVP loop (viewer accept/rsvp → this dashboard).
- Verified: `tsc` clean; 4 stats + charts render; 참석 filter → 6 rows (all yes), name search → 1 row.
- Follow-up required: yes — real response data + pagination; bulk actions on selected rows;
  per-invitation switching (currently the wedding sample).

### 2026-09-05 — Gaming viewer (screen 17, 롤 파티)

- Scope: Implemented the Gaming theme at `/i/[slug]` — LoL party invitations for 빠른대전 / 내전 / 랭크.
- PRD reference: §2 (fun/versus + small-group scope). Genspark: `design/17_viewer_gaming.html`.
- Decisions:
  - New theme `gaming` (dark #14101E + neon-pastel glow). Added 4 section types
    **gInfo, lanes, tierChart, champions**; reused cover/countdown/rules/accept/ending by
    extending their content (cover `imgFilter` for per-scenario hue tint; countdown/rules gained
    optional section-header fields `eyebrow`/`title`/`titleLine`).
  - Renderers under `sections/gaming/` share a `GSection` shell (neon eyebrow + gradient-accent
    heading). `em` runs map to gradient-clip text via `.iv.t-gaming` CSS (mockup used `.accent`).
  - Lane roster models open slots (`open: true` → dashed slot + "모집" empty tier) and tier badges
    via `tierClass` (iron…master). Summoner+tag kept as one string (tag dimming is cosmetic-only).
  - 3 samples in `sample-gaming.ts` (lol-quick/scrim/rank), spread into `samples.ts`.
- Verified: `tsc` clean; all 3 scenarios render at `/i/lol-quick|scrim|rank` (cover tint differs per
  scenario, roster open slots, tier chart 7-col, champion pool picked-glow, gradient CTA). Earlier
  console errors were stale HMR buffer (globals.css imports are at top; tsc confirms TS clean).
- Follow-up required: yes — join-slot interaction is visual-only in the mockup; wire to RSVP later.

### 2026-09-05 — Cute viewer (screen 12, MOMO 집들이)

- Scope: Implemented the Cute theme at `/i/[slug]` — warm pastel housewarming with the MOMO mascot.
- PRD reference: §2 (birthday/housewarming/baby everyday-celebration scope). Genspark:
  `design/12_viewer_cute.html`.
- Decisions:
  - New theme `cute` (pastel gradient doc, rounded 20–28px cards, bounce-animated MOMO mascot).
    Added 1 section type **notice** (icon+title+desc list w/ per-item tone). Reused
    cover/date/location/gallery/rsvp/ending by extending content: cover `mascot`, date `pill`,
    location `photo`+`address`.
  - `CCard` shell (colored eyebrow pill + heading + body). Eyebrow color is theme styling, so it's
    fixed per cute renderer (date=butter, location/gallery=sage, notice=lav, rsvp=rose) rather than a
    data field — add a content field only if a sample needs to override.
  - Mascot is a defining feature (per-invitation), so kept as data (`cover.mascot`, default
    momo-party); ending mascot momo-card is constant → hardcoded in `CuteEnding`.
  - Share pill reuses the theme-agnostic base (already dark + `--wax` primary = mockup spec).
  - 1 sample `sample-cute.ts` (cozy-home) — mockup has a single scenario.
- Verified: `tsc` clean; `/i/cozy-home` renders cover (mascot/floating shapes/rose-em title/butter
  pill/D-42), location (photo+address+buttons), notice (4 toned icons), 3-col gallery, tinted RSVP
  (갈게요 selected+heart, click switches), MOMO ending. Reset viewport after.
- Follow-up required: yes — more cute samples (birthday/baby/돌잔치) + a birthday mascot variant;
  RSVP selection is local-only (wire to backend later).

### 2026-09-05 — Editorial viewer (screen 13, 매거진 파티)

- Scope: Implemented the Editorial theme at `/i/[slug]` — magazine/film party invite.
- PRD reference: §2 (party/celebration scope, distinct visual direction). Genspark:
  `design/13_viewer_editorial.html`.
- Decisions:
  - New theme `editorial` (film-grain cover overlay, serif Fraunces + italic, big Manrope section
    numbers, magazine grid). Added 1 section type **quote**; everything else reuses shared types via
    small optional additions: cover `coverSub`; message `num`/`dropCap`/`twoCol` (→ `EditorialArticle`);
    details/location/gallery/rsvp `num` (+ location `photoCap`, gallery `caption`, rsvp `innerTitle`);
    ending `colophon`. This is the superset model (§7.1) at its clearest — a `message`/`location`/
    `gallery`/`rsvp` section is renderable by any theme; editorial just reads a few more fields.
  - `ESection` shell (section number + label + serif headline). Drop-cap = first paragraph's first
    char split into data (`dropCap`) so the paragraph text flows around it. Mag gallery span layout
    (p1–p5) is applied by index in the renderer (CSS), no per-image layout data.
  - Location action buttons reuse the global `.btn`/`.btn-outline`/`.btn-primary` tokens.
  - Share pill reuses the theme-agnostic base (dark + `--wax` = mockup spec).
  - 1 sample `sample-editorial.ts` (after-hours).
- Verified: `tsc` clean; `/i/after-hours` renders all 8 section types — grain cover w/ issue no. +
  split footer, drop-cap article, bordered details table, full-bleed location photo+caption+buttons,
  rose serif-italic pull quote (decorative quote marks), magazine grid gallery, dark RSVP box (YES
  selected, click switches), oversized SEE YOU/after hours ending + colophon. Reset viewport after.
- Follow-up required: yes — RSVP selection local-only; Story/Magazine reading modes still pending.

### 2026-09-05 — Developer viewer (screen 14, 터미널) — viewer set COMPLETE

- Scope: Implemented the Developer/Terminal theme at `/i/[slug]`. This completes all 8 viewer themes
  (romantic, minimal, cute, editorial, developer, battle, timeline, gaming).
- PRD reference: §2 (dev meetup / study-group meetup scope). Genspark: `design/14_viewer_developer.html`.
- Decisions:
  - New theme `developer` (dark #0D0F0A, DM Mono, ANSI palette, CRT scanlines on `.iv-doc::before`).
    **Added zero new section types** — the strongest proof of the superset model (§7.1): the standard
    cover/date/location/schedule/gallery/rsvp/ending sections re-render as a terminal session.
  - Small optional field additions only: cover `from`+`json` (syntax-highlighted payload), date
    `subLabel` (bigDate/countdown/dataGrid already existed), location `rows` (Kv output lines),
    rsvp `progress` (ASCII bar). Section badges (D-32, "4 items") are derived from data or constant
    per section; titlebar + ASCII banner + colophon are theme chrome hardcoded in cover/ending.
  - `DSection` shell ("# name" + optional badge). RSVP options are `[✓]`/`[ ]` div-buttons with
    keyboard handlers; progress bar built with ▓/░ from `progress.filled/total`.
  - Share pill reuses base (dark + `--wax`), with green icon tint for flavor.
  - 1 sample `sample-developer.ts` (dev-meetup).
- Verified: `tsc` clean; `/i/dev-meetup` renders titlebar, colored command lines, MOI LETTER ASCII
  banner, JSON block (gold keys / green str+date+bool / blue num), datetime ASCII + table, location
  output + `$` buttons, schedule table, hue-filtered ASCII gallery, `[✓]` RSVP + progress bar, share
  buttons, echo ending + colophon. Reset viewport after.
- Follow-up required: yes — RSVP/actions are local-only stubs; wire share/copy/cal + RSVP to backend.

### 2026-09-05 — Mobile editor (screen 07) + CSS keyframes bug fix

- Scope: Implemented the mobile editor (bottom-sheet model) at `/editor`, sharing ONE state with the
  desktop editor (CLAUDE.md §7.4: mobile must use bottom-sheet nav, not a shrunk desktop inspector).
- PRD reference: §12 (editor), §7.4. Genspark: `design/07_editor_mobile.html`.
- Decisions:
  - `/editor` is now responsive: `EditorClient` owns all editing state/actions and renders BOTH
    `.ed-desktop` (existing 3-col) and `<MobileEditor>` (`.ed-mobile`), toggled by a `@media
    (max-width: 960px)` breakpoint. State is shared by passing an `EditorApi` bag to MobileEditor —
    no duplicated reducer logic (§5/§14). Shared constants/helpers extracted to `editor-shared.ts`.
  - Mobile layout: sticky top bar (back/title+saved/preview/publish) + live `<InvitationViewer
    contained>` (flex:1 scroll) + 4 bottom tabs → bottom sheet with content/design/sections/anim
    panels. Real phone frame chrome (notch/statusbar/home-indicator) dropped — in a real mobile
    browser the app IS the screen.
  - Verified live editing drives the shared draft: switching theme (Romantic↔Minimal) re-renders the
    preview (`.iv t-minimal`), accent sets preview `--wax` (#F5D896), cover/sections/mode share the
    same handlers. Sheet sub-tabs (Cover/Message/… , Theme/Color/…) are decorative jump pills as in
    the mockup (its JS only toggles active, no filtering).
- **Latent CSS bug found + fixed**: a `@keyframes` nested INSIDE a style rule makes Lightning CSS
  drop that rule's *own* declarations (not just the keyframes). This silently dropped
  `.editor-page { height:100vh; overflow:hidden }` (pulse-dot) — which broke the mobile fixed-height
  shell — and the direct declarations of `.iv.t-cute`/`.iv.t-gaming`/`.iv.t-timeline` (c-bounce/
  g-pulse/tl-pulse). Hoisted all these keyframes to top level. Also scoped the desktop editor's
  tablet fallback `@media` to `(min-width:961px) and (max-width:1024px)` so it no longer fights the
  mobile shell below 960px. Build now compiles the editor/viewer CSS without keyframes warnings.
- Verified: `tsc` clean; `next build` succeeds (all routes); desktop editor unchanged (grid
  `280px 1fr 320px`, overflow hidden); mobile editor renders at 375px with working sheet + live edits.
- Follow-up required: yes — (1) `wizard.css` still has 2 nested `@keyframes` (wiz-fade-in,
  cep-slide-in) with the same latent bug — spawned as a separate task. (2) Mobile Layout/Animation
  timing controls are stubs; overlay slider is visual-only. (3) Save/publish still stubbed.

### 2026-09-05 — Editor content editing expansion (desktop)

- Scope: Expanded the desktop editor's Content tab from cover/message/location to also edit
  **date, schedule, gallery, rsvp** (the romantic invitation's full section set). User picked
  "에디터 편집 확장" as the next lane.
- Decisions:
  - Reused the existing `find`/`patch`/`Field` pattern; added `date`/`gallery`/`schedule`/`rsvp`
    finds. Editors: date (eyebrow/title/D-day countdown days), schedule (eyebrow/title + per-item
    time/title/desc with **add + remove**), gallery (eyebrow/title; image upload deferred), rsvp
    (title/body/options — one per line). Also added a title field to the message editor.
  - Rich titles collapse to plain text on edit (existing first-cut behavior; `plainTitle` +
    `[[v]]`), consistent with the location editor. Schedule item add/remove mutate `content.items`
    via `patch`, re-rendering the live preview.
  - Small inspector CSS added (`.insp-subitem`/`.insp-subitem-head`/`.insp-add`).
- Verified: `tsc` clean; at 1280px the Content tab shows all 7 groups; editing schedule item #1
  title shows live in preview, "+ 일정 추가" adds a 5th item (visible in preview), RSVP options
  textarea rewrites the preview's options (new options in, 미정 out). Reset viewport after.
- Follow-up required: yes — mirror these editors in the mobile `ContentPanel` (next increment);
  gallery image upload/reorder; rich-text (em) editing without collapsing.

### 2026-09-05 — Editor content expansion (mobile) — matches desktop

- Scope: Mirrored the desktop Content editors into the mobile bottom-sheet Content panel, so both
  editors edit the same full section set. Extended `EditorApi` with date/gallery/schedule/rsvp and
  passed them from `EditorClient` (still one shared state).
- Decisions: mobile `ContentPanel` now renders message(title+body), location(name+addr),
  date(eyebrow/title/D-day), schedule(eyebrow/title + per-item time/title/desc with add·remove),
  gallery(eyebrow/title), rsvp(title/body/options) using `MField` + `.m-subitem`/`.m-add` styling.
  Desktop and mobile keep separate JSX (different `Field`/`MField` + styling) but share all state
  and `patch` logic — no duplicated reducer.
- Verified: `tsc` clean; mobile 내용 sheet shows all 7 groups + 4 schedule item editors + add;
  editing a schedule item title reflects live in the mobile preview. Reset viewport after.
- Follow-up required: gallery image upload/reorder; rich-text (em) editing; wire save/publish.

### 2026-09-05 — Editor: Ending editing (desktop + mobile) — romantic fully editable

- Scope: Added the Ending section editor (맺음말/서명) to both editors. With this, all 8 sections
  of the romantic invitation (cover/message/date/location/gallery/schedule/rsvp/ending) are editable.
- Decisions: `EndingContent` signature/names via `Field`/`MField` + `patch`; `ending` added to
  `EditorApi` and the fallback "nothing editable" condition. Same shared-state pattern.
- Verified: `tsc` clean; desktop Content tab shows all 8 groups, editing 맺음말 → "with love & joy,"
  reflects live in preview; mobile 내용 sheet also lists all 8 groups incl. Ending. Reset viewport.
- Note: git index had been corrupted by an interrupted commit; rebuilt via `rm .git/index && git reset`
  (working tree preserved) before committing.
- Follow-up: gallery image swap/upload; Layout/Animation config (needs viewer support); wire save/publish.

### 2026-09-05 — Editor draft persistence (localStorage autosave)

- Scope: Editor edits now survive a page refresh; the "Saved" badge is backed by real writes.
- Decisions: `EditorClient` loads `{draft,title,hidden,accent}` from `localStorage` on mount
  (SSR renders the sample, a client effect swaps in the saved draft — no hydration mismatch) and
  autosaves on every change once hydrated. 저장 button flushes explicitly; 되돌리기 resets to the
  sample (autosave then persists that). All reads/writes wrapped in try/catch (private mode / quota).
  Marked `// ponytail: localStorage draft store — swap for a real backend when multi-device/sharing lands`.
  Both editors share the state, so mobile persists too.
- Verified: `tsc` clean; at 1280px edited cover 이름1 → "지수TEST", it persisted to localStorage,
  and after a full reload the input + live preview both showed "지수TEST". Cleared the test value.
- Ceiling: per-browser only — a shared invitation URL opened by a guest won't see the creator's
  draft. Real cross-device persistence + sharing needs the backend lane.

### 2026-09-05 — Editor loads any invitation by slug (all 8 themes)

- Scope: The editor previously always loaded the romantic sample. Now it resolves `?slug=` on mount
  and edits that invitation; dashboard "edit" links pass the slug. Persistence is per-slug.
- Decisions: mount effect reads `?slug=` (via `window.location`, like the wizard), loads
  `getInvitation(slug)` (sample) or the per-slug saved draft; `keyFor(slug)` namespaces localStorage;
  `defaultTitleFor` derives the title from cover names, else the slug. 되돌리기 resets to that slug's
  sample; 저장 writes that slug's key. No `?slug=` → romantic (unchanged).
- Value: all 8 themes now open in the editor — live preview renders the real theme, section list
  supports select/reorder/hide/dup/delete, and common sections (cover/message/location/…) are editable.
  Theme-specific section editors (versus/roster/lanes/menu/…) still show the "순차적으로 추가" note.
- Verified: `tsc` clean; `/editor?slug=jogi-battle` → `iv t-battle`, 9 sections (커버/매치업/경기 정보/
  카운트다운/규칙/…); `/editor` (no slug) → `iv t-romantic`, title "지수 · 민준". Reset viewport.
- Follow-up: editors for the remaining theme-specific section types; nicer default titles.

### 2026-09-05 — Editor: versus/countdown/rules/accept editors (desktop)

- Scope: Added desktop Content editors for the shared types countdown/rules/accept (help battle,
  gaming AND timeline) plus battle-specific versus. Battle invitations are now substantially editable
  (cover/location/versus/countdown/rules/accept/ending).
- Decisions: same `find`/`patch`/`Field` pattern. versus edits home/away name+meta; countdown per-cell
  n+l; rules title + per-rule t/d with add/remove; accept title/sub/accept/decline. Fallback condition
  extended. Reuses `.insp-subitem`/`.insp-add`.
- Verified: `tsc` clean; `/editor?slug=jogi-battle` Content tab shows Cover/Location/Versus/Countdown/
  Rules/CTA/Ending; editing versus 홈팀 이름 → "우리동네 FC" live in preview. Cleared test value.
- Follow-up: mirror these in mobile ContentPanel; matchInfo + roster editors; remaining theme types
  (gInfo/lanes/tierChart/champions, timeline/menu/checklist/cost/route/dayPlan/details, notice, quote).

### 2026-09-05 — Editor: timeline/checklist/details editors (desktop)

- Scope: Desktop Content editors for timeline (진행 순서), checklist (준비물), details (정보) — the core
  집들이/번개/MT content. Each supports item add/remove.
- Verified: `tsc` clean; `/editor?slug=jibdeuli` → `iv t-timeline`, Content shows Cover/Location/CTA/
  Timeline/Checklist/Details/Ending; editing a timeline item title → "집들이 시작!" live in preview.
- Follow-up: menu/cost/route/dayPlan (timeline), matchInfo/roster (battle), gInfo/lanes/tierChart/
  champions (gaming), notice (cute), quote (editorial); + mobile parity for all editors added since
  the romantic set.

### 2026-09-05 — Editor: notice/quote/lanes editors (desktop)

- Scope: Desktop editors for notice (cute), quote (editorial), lanes (gaming 라인업). notice items
  add/remove; lanes edits per-player name/summoner/tier.
- Verified: `tsc` clean; lol-quick shows Lanes (editing a player name → "김프로" live); cozy-home shows
  Notice; after-hours shows Quote (+ Details from the prior increment). Cleared test value.
- Follow-up remaining: menu/cost/route/dayPlan (timeline), matchInfo/roster (battle),
  gInfo/tierChart/champions (gaming); + mobile parity for all editors beyond the romantic set.

### 2026-09-05 — Editor: gInfo/tierChart/cost editors (desktop)

- Scope: Desktop editors for gInfo (gaming 매치 정보, cells add/remove), tierChart (gaming 티어 분포),
  cost (timeline 비용 — total/split/eyebrow).
- Verified: `tsc` clean; lol-rank shows 매치 정보 + 티어 분포; yangyang-mt shows Cost · 비용.
- Remaining desktop editors: menu, route, dayPlan (timeline, nested), roster (battle, nested),
  matchInfo (battle, nested value parts), champions (gaming, emoji) — lower value / nested; + mobile
  parity for all editors beyond the romantic set.

### 2026-09-05 — Editor: route/roster/menu/dayPlan editors (desktop section editing ~complete)

- Scope: Desktop nested-list editors for route (MT 이동경로), roster (battle 명단, groups→players
  w/ add·remove), menu (집들이 메뉴, cards→items w/ add·remove), dayPlan (MT 일별, days→items w/ add·remove).
- Verified: `tsc` clean; yangyang-mt shows Route + Day Plan (editing a route stop → "양양 도착!" live);
  jogi-battle shows Roster; jibdeuli shows Menu. Cleared test value.
- Status: desktop Content editing now covers **every section type except** matchInfo (battle, nested
  {k, v:[{t,u?}]} value parts — awkward as plain fields) and champions (gaming, emoji picker — low value).
- Follow-up: those two remaining types; mobile ContentPanel parity for all editors beyond the romantic set.

### 2026-09-05 — Editor: extract shared ContentEditors → full mobile parity (no duplication)

- Scope: Extracted the entire desktop Content-tab editor set into `content-editors.tsx`
  (`<ContentEditors draft patch>`), and pointed BOTH the desktop inspector and the mobile bottom
  sheet at it. Mobile now edits every section type the desktop can (versus/roster/menu/dayPlan/lanes/
  gInfo/etc.), not just the romantic subset. One source of truth — no drift.
- Decisions: ContentEditors computes its own `find` from `draft` + uses `patch`; emits `.insp-*`
  markup, already styled under `.editor-page` so it works in the mobile sheet with no new CSS.
  Slimmed `EditorApi` (removed message/location/date/gallery/schedule/rsvp/ending; kept `cover` for
  the Design panel). Removed the now-dead `Field` (editor-client) and `MField` (mobile). Mobile
  content sub-tab chips now derive from the invitation's actual sections (deduped) instead of a fixed
  wedding list.
- Verified: `tsc` clean; desktop `/editor` (romantic) renders all 8 editors + edit flows ("리팩터OK");
  mobile `/editor?slug=jogi-battle` content sheet shows Cover/Location/Versus/Countdown/Rules/CTA/
  Roster/Ending and versus edit flows ("모바일FC"). Cleared test values.
- Remaining: matchInfo + champions editors (low value); gallery image upload; Layout/Animation config.

### 2026-09-05 — Backend foundation: Supabase (anonymous/link MVP), code-first

- Scope: Data layer for the backend lane. User chose Supabase + anonymous/link ownership + start
  code-first (activates when keys are added). This slice = schema + server client + store + wire the
  public viewer read; editor publish + RSVP UI wiring come next.
- Decisions:
  - Ownership without login: each invitation has a secret `edit_token` (link-based). All writes go
    through Next server code using the **service role** (bypasses RLS) and verifies the token; the
    service key has no NEXT_PUBLIC_ prefix so Next keeps it off the client. RLS is ON with two anon
    policies (read live invitations, insert RSVP to live) — proper auth (Kakao) + owner column can
    layer on later.
  - Graceful fallback: `isDbEnabled()` false (no keys) → the store returns bundled samples, so the
    app runs unchanged today and "turns on" when `.env.local` is filled. `getPublishedInvitation`
    only returns published/unlisted rows.
  - `@supabase/supabase-js` added (needed now + for Auth/Storage later). `.env.example` added;
    `.gitignore` keeps real `.env*` out but un-ignores `.env.example`.
- Verified: `tsc` clean; `npm run build` passes (`/i/[slug]` now ƒ dynamic); `/i/jisoo-minjun` still
  renders the romantic sample via fallback (no keys), no errors.
- Next: publish Server Action + wire editor 발행 (create/edit → DB, store edit_token per slug in
  localStorage, return public URL); then RSVP submit (viewer) + host list (dashboard); then Storage
  (gallery upload); then Kakao auth. Pre-existing non-fatal warning: nested @keyframes in wizard.css.

### 2026-09-05 — Backend: publish flow wired (editor → DB)

- Scope: 발행 now persists. `publishInvitationAction` (server action) → `upsertInvitation`.
- Decisions: new invitation (no editToken) → server mints a fresh unique slug (`inv-xxxx`) so it never
  clobbers a sample/other row, inserts, returns {slug, editToken, url}. Editor stores editToken in
  localStorage (`chodaekung:editor:token:<slug>`), switches its slug to the published one, so
  re-publish updates the owned row. PublishDialog maps visibility (draft/unlisted/public→published),
  shows real origin-based URL + status; copy/share use the live URL.
- Verified: `tsc` + `npm run build` clean; in dev without keys, 발행하기 shows the graceful
  "백엔드가 아직 설정되지 않았어요" status (no crash). Real persistence activates when keys are set.
- Next: RSVP submit (viewer) + host list (dashboard).

### 2026-09-05 — Backend: RSVP guest submit (viewer)

- Scope: Guests can now RSVP. Replaced the static share pill with `<ShareBar>` (client): 카톡/링크 copy
  + primary CTA opens a theme-agnostic RSVP form (name + options) → `submitRsvpAction` → DB.
- Decisions: one submit path for all themes (avoids wiring every theme's RSVP renderer). Options come
  from the invitation's rsvp section (else accept CTA, else 참석/미정/불참). Modal CSS is base-level
  (theme-agnostic) in viewer.css; hidden in editor preview via existing `.iv-contained .share-pill`.
- Verified: `tsc` clean; `/i/jisoo-minjun` → primary CTA opens modal with 참석/미정/불참; submit without
  keys shows graceful "백엔드가 아직 설정되지 않았어요". Inserts for real when keys + a published row exist.
- Next: host RSVP list — wire `/rsvp` dashboard to `listRsvps(slug, editToken)`.

### 2026-09-05 — Backend: RSVP host list (dashboard) — RSVP loop complete

- Scope: `/rsvp` reads real responses when opened as `/rsvp?slug=<slug>` and the owner token is in
  localStorage (`listRsvpsAction` → `listRsvps`, edit_token verified). Otherwise the mock demo shows
  (no regression). Chip counts / table header / footer reflect live data when live.
- Decisions: mapped `RsvpRow` → the existing table Row (response label → yes/no/maybe, guests → +N,
  relative time); `side` is "—" (simple schema has no bride/groom split). Stats cards + charts remain
  illustrative demo. RSVP loop now closed: guest submits via ShareBar → DB → host sees it here.
- Verified: `tsc` + `npm run build` clean; `/rsvp` (no slug) still renders the 9-row demo, no errors.

### 2026-09-05 — Auth slice 1: sign-up/login (Supabase Auth, email/password)

- Scope: Account creation + login. User asked for 회원가입 + managing one's own invitations. Chose
  email/password (self-contained; Kakao later — needs a Kakao dev app). Two slices: this = auth
  foundation + UI; next = owner_id + dashboard.
- Added: `@supabase/ssr`; `supabase-browser.ts` (createBrowserSupabase/authEnabled) for client auth;
  `supabase-server.ts` (createServerSupabase/getCurrentUser) reads the session from cookies;
  `src/middleware.ts` refreshes the session cookie; `/login` page (client) — combined login/signup with
  email confirm handling, errors, mode toggle; `login.css`.
- Gotcha: adding `middleware.ts` needs a dev-server restart (Next compiles middleware at boot) — 500
  "Cannot find the middleware module" until restarted.
- Verified: `tsc` + `npm run build` clean; `/login` renders (WELCOME BACK / 로그인), email+password
  inputs wired, toggle → 회원가입. (Did NOT create a test account — user will do the real sign-up.)
- Follow-up: Next 16 deprecates `middleware` → `proxy` file convention (still works; rename later).
  Slice 2: owner_id migration + RLS, publish sets owner, dashboard lists the user's invitations + logout.

### 2026-09-05 — Logo spacing fix + remove pricing + wire landing nav

- Logo (`#chodaekung-lockup` sprite): pushed "초대" right (x115→130) for breathing room from the MOMO
  mascot, and pulled the 쿵 wax seal left (translate 285→272) so 초대쿵 reads as one wordmark; moved
  the sparkle to follow.
- Removed the pricing section + `plans` data + `#pricing` nav link (user isn't using pricing);
  dropped "Pricing" from the footer Product column.
- Wired landing navigation with next/link: logo→/, 로그인→/login, 무료로 만들기→/new (nav/hero/final),
  템플릿 구경/전체 템플릿 보기→/templates. (Buttons → styled Links; Button import removed.)
- Verified: `tsc` + `build` clean; logo renders with corrected spacing.

### 2026-09-05 — Auth slice 2b: dashboard manages the user's own invitations

- `/dashboard` is now login-gated (server: getCurrentUser → redirect /login if none) and lists the
  signed-in user's invitations from DB (listMyInvitations → cards). Stats/tabs/counts derived from
  real data; sidebar shows the user's name+email with a logout button (signOut → /login). RSVP nav
  → /rsvp. Empty state for new accounts.
- Verified: `tsc` + `build` clean (/dashboard now ƒ dynamic); unauthenticated `/dashboard` redirects
  to `/login`. (Authed data path verified by logic + patterns; user will sign up to see live cards —
  I don't create accounts.)
- Note: card analytics show "—" placeholders (view/RSVP counts per card = future queries).

### 2026-09-05 — Live on Vercel verified + re-publish fix

- Verified https://chodaekung.vercel.app live: landing (logo/nav/no-pricing), anonymous publish →
  DB row (inv-wzry1x5b), `/i/<slug>` renders from DB, RSVP submit works. Env + DB + migration 0002
  all live on Vercel; auto-deploy from GitHub push confirmed.
- Bug fixed: re-publish used the draft/sample slug + a now-set editToken, creating a duplicate row
  (and a stray `jisoo-minjun` DB row). PublishDialog now re-publishes against `publishedSlug ??
  invitation.slug`, so re-publish updates the created row. (User can delete the stray test rows
  inv-*/jisoo-minjun in Supabase Table Editor.)
- Auth sign-up/dashboard live path is the user's to verify (I don't create accounts/enter passwords).

### 2026-09-05 — OG/Kakao share cards for /i/[slug]

- `generateMetadata` on the invitation route builds og:title (cover names/title), og:description
  (date · location), og:image (cover photo), + twitter summary_large_image. `metadataBase` in the
  root layout (NEXT_PUBLIC_SITE_URL → VERCEL_URL → localhost) makes image URLs absolute.
- Verified locally: /i/inv-h0buf4qe head has og:title "지수 · 민준", og:description
  "2026. 05. 24 … · 성수 가든", absolute og:image. KakaoTalk link previews show the card.
- Note: set NEXT_PUBLIC_SITE_URL=https://chodaekung.vercel.app on Vercel so OG image URLs point at the
  stable domain (not the per-deploy VERCEL_URL).

### 2026-09-05 — Dashboard real view/RSVP counts

- Migration 0003: `invitations.views` + `increment_views(slug)` RPC (security definer). `bumpViewAction`
  (service role) is fired from `<ViewPing>` on the live viewer only (not the editor preview).
- `listMyInvitations` now returns `views` + `rsvpCount` (rsvp rows counted per slug); resilient — if
  the `views` column isn't there yet it falls back (views=0), so the dashboard never breaks pre-0003.
  Dashboard cards show real Views/RSVP instead of "—".
- Verified: `tsc` + `build` clean; viewer renders with ViewPing (RPC no-ops until 0003). Count display
  is login-gated (dashboard) — verified by logic; user sees it after login.
- Requires migration 0003 for view counts to accrue (RSVP counts work already).

### 2026-09-05 — Gallery photo upload (Supabase Storage)

- Migration 0004: public `invite-photos` bucket + read/insert policies.
- `src/lib/photo.ts` `photoUrl(src)` — full URL passthrough (uploaded) or bundled asset by name;
  applied to all 5 gallery renderers (romantic/minimal/cute/editorial/developer) so uploaded images
  render. `src/lib/db/upload.ts` uploads via the browser client (5MB/image limit) → public URL.
- ContentEditors gallery section: thumbnail grid with per-image remove + "+ 사진 업로드" (PhotoUpload),
  appends the uploaded URL to gallery.images. Works in desktop + mobile editors.
- Verified: `tsc` + `build` clean; gallery editor shows thumbs + upload input. Actual upload needs
  migration 0004 run (bucket). (Cover-photo upload can reuse the same mechanism later.)

### 2026-09-05 — Editor: no auto-filled default values (user preference)

- Per "기본값은 자동으로 넣지말아줘": adding items/sections no longer inserts placeholder text
  (새 일정/새 규칙/새 항목/새 인원/새 메뉴/새 경유지/New Section). New rows/sections start with empty
  strings (structural icon defaults like ic-info/ic-pin kept). Applies across schedule/timeline/
  dayPlan/rules/checklist/details/gInfo/notice/route/roster/menu + addSection.
- Sample invitations (templates) are left as-is. Open question surfaced to user: whether a brand-new
  invitation should also start blank (no romantic sample) vs. as a template.

## Cover layout variants (GenericCover)
- Added CoverContent.layout ("theme" | photo-bottom | photo-center | split | text). "theme" (default)
  keeps each theme's own cover renderer untouched; the others render a shared, theme-agnostic
  GenericCover (src/components/viewer/sections/generic-cover.tsx) intercepted at the single dispatch
  point in invitation-viewer.tsx (s.type==="cover" && layout && layout!=="theme").
- Rationale: each of the 8 themes has its own cover root class (.iv-cover/.ivm-cover/.g-cover/…), so a
  cross-theme CSS modifier isn't possible. GenericCover sits at top level in viewer.css and inherits the
  enclosing .iv.t-<theme> tokens (--wax accent, --wax-deep panel, --font-serif/-en), so one component
  themes correctly under any theme (verified romantic + gaming). Labels: 클래식/히어로/스플릿/미니멀.
- Editor picker (radio-group / m-radios) added to the Cover Section on both desktop (content-editors)
  and mobile (mobile-editor DesignPanel); live preview updates via InvitationViewer contained.

## Add-section palette = theme's own sections + mobile type-change
- addableTypes was ADDABLE_SECTIONS (7 generic types) ∩ theme, so theme-specific themes showed almost
  nothing in the "+" menu (gaming = 장소/엔딩 only). Now addableTypes = Object.keys(themeRegistry[theme])
  minus "cover" — the theme's full section palette in its natural order (gaming = 9). ADDABLE_SECTIONS
  removed (dead).
- blankSection expanded from 7 cases to every SectionType (details/timeline/menu/checklist/cost/route/
  dayPlan/quote/notice/versus/matchInfo/countdown/rules/roster/accept/gInfo/lanes/tierChart/champions),
  each an empty shell (empty rows/arrays per "no auto default values"); default still → message.
- Section type-change added to the MOBILE editor (was desktop-only): each m-sec row is now a
  m-sec-type-select; EditorApi gained changeSectionType. Type-change options on both editors =
  ["cover", ...addableTypes] so any section (incl. cover) can convert and it's reversible.
- Limitation: converting between theme-specific types works only within a theme that renders both;
  a type the theme doesn't render is simply not offered.

## Theme-aware blankInvitation + wizard mood → theme/accent
- blankInvitation(theme) now builds the theme's OWN section set (THEME_DEFAULT_SECTIONS via
  blankSection per type) + a theme-appropriate cover photo (THEME_COVER), instead of always the
  romantic section set. romantic default is unchanged (backward compatible). Fixes blank-start for
  non-romantic themes (previously unsupported sections rendered null).
- The /new wizard's custom-event mood picker (따뜻하게/재미있게/…) was collected but discarded. It now
  maps (MOOD_THEME) to a starting theme + accent, passed through the wizard→editor sessionStorage seed
  (WizardSeed gained theme/accent); the editor applies them on a blank start. Verified: custom + a mood
  opens the editor in that theme with the accent and the theme's section set.
- blankSection ids gained a random suffix (batch-built sections can't collide).

## Add to calendar (.ics)
- Invitation gained a canonical `eventStart` (ISO YYYY-MM-DD all-day, or YYYY-MM-DDTHH:mm), separate
  from the cover's decorative dateLabel. src/lib/calendar.ts builds a universal .ics (iOS/Android/
  Apple/Outlook native, Google-importable) via downloadIcs(eventStart, title, location, details).
- Set from the /new wizard (native date/time → eventStart in the seed) and from an editor field
  ("행사 일시 (캘린더 추가용)", datetime-local, Content tab) so template-started invitations get it too.
- ShareBar shows a "캘린더" button (in the pill) only when eventStart exists; InvitationViewer passes
  eventStart + the location section's title. Verified: preview shows the button, .ics has correct
  DTSTART/SUMMARY, pill doesn't overflow.

## "마음 전하기" (account) section — copy-to-clipboard bank accounts
- New section type `account` (AccountContent: eyebrow/title/note + accounts[{side,bank,number,holder}]) —
  the near-universal Korean invitation feature (축의금/부조금 계좌).
- One theme-agnostic renderer (src/components/viewer/sections/account.tsx): a neutral info card with a
  per-account "복사" button (navigator.clipboard). Registered for ALL themes via a `common` spread in
  section-registry (also makes future shared sections easy). Styled top-level in viewer.css (.iv-account).
- Editor: content editor (add/edit/remove accounts) mirroring the rules-list pattern; SECTION_META entry
  (마음 전하기 / ic-heart) so it shows in the add menu + type-change for every theme. blankSection covers it.
- Verified: offered in add menu, adds, editor edits, viewer renders the card + copy button with correct text.

## D-Day countdown (dday) section
- New `dday` section: a live countdown (일/시/분/초, 1s tick) to the invitation's canonical eventStart.
  Theme-agnostic renderer (src/components/viewer/sections/dday.tsx), registered via the `common` spread.
- Target comes from invitation.eventStart (set by the wizard's date/time or the editor "행사 일시"), so it
  reuses the single canonical datetime (also used by add-to-calendar). InvitationViewer special-cases the
  dday render to inject target (registry renderers only receive `content`).
- State starts null → no SSR/hydration mismatch; renders nothing when eventStart is unset (editor hints to
  set 행사 일시). SECTION_META + blankSection cover it. Verified: ticks live, correct numbers, graceful when unset.

## 방명록 (guestbook) section — guest congratulatory messages (DB-backed)
- New `guestbook` section (GuestbookContent = eyebrow/title/note header; messages live in the DB).
- Persistence mirrors RSVP: migration 0005_guestbook.sql (guestbook table + FK + anon insert & public-read
  policies gated to live invitations). store: submitGuestbookEntry / listGuestbook (service role, gated by
  isLiveInvitation). actions: submitGuestbookAction / listGuestbookAction (both public).
- Viewer GuestbookSection (client): fetches messages on the live page, posts new ones, optimistic append.
  slug optional + `noDb` guard so preview/editor (and the registry render path) stay DB-free and previewable.
  Registered via `common` spread; InvitationViewer special-cases the render to pass slug + preview(||contained).
- Editor: header content editor + SECTION_META (방명록 / ic-message). blankSection covers it.
- USER STEP: run supabase/migrations/0005_guestbook.sql for the guestbook to persist live (like 0003/0004).
- Verified (client/preview path): addable, renders form + empty state, optimistic message card on submit.

## Live 참석자 roster (attendees) — names fill from 참석 RSVPs in real time
- New `attendees` section: shows the names of everyone who RSVP'd 참석, filling live on the invitation.
- Reads the EXISTING rsvps table (no new migration): store.listAttendees(slug) → names where response="참석",
  gated to live + service-role (only the NAME is exposed; full RSVP stays owner-only). action listAttendeesAction.
- AttendeesSection (common section, special-cased in InvitationViewer for slug/preview): fetches on the live
  page, polls every 12s, and refetches instantly on the "chodaekung:rsvp" window event that ShareBar fires on
  a successful RSVP → near-real-time on the same page.
- ShareBar: pre-fills the name from the signed-in account (logged-in guests show their real name); shows a
  consent note ("'참석' 선택 시 이름이 명단에 표시돼요") when the invitation has an attendees section (hasAttendees).
- Editor: header content editor + SECTION_META (참석자 명단 / ic-users). Verified: addable, renders, empty
  state, consent note appears in the preview RSVP form.

### 2026-09-09 — P2 UI/UX audit (untouched surfaces) + P3 product decisions

- Scope: extended the `improve-ui` audit to the four surfaces never given a dedicated pass — `/new` wizard,
  `/rsvp`, `/settings`, `/media` (prior passes covered landing/login/viewer/editor/dashboard). Source-based
  (all login-gated). Ran 4 parallel audit agents; then validated every candidate against the authoritative
  Genspark mockups (`design/09_rsvp_dashboard.html`, `design/05_...`, `design/assets/tokens.css`) before acting.
- Audit yield: `/settings` clean. `/media` 1, `/rsvp` 3, `/new` 2 candidates. Plans in `design-plans/`
  (each carries a RESOLUTION header).
- Applied (3):
  - **`/media` PhotoUpload unstyled — FIXED (root cause).** `PhotoUpload` renders `.insp-add`/`.insp-photos`/
    `.insp-photo`, defined only inside `editor.css`'s `.editor-page {}` nesting — but `editor.css` is imported
    only by `src/app/editor/page.tsx`, so it never loads on `/media`. Moved those 6 rules (verbatim, un-nested)
    from `editor.css` → `globals.css` (root-layout-loaded, global) and removed from `editor.css`. Single
    definition; editor + `/media` both styled. (The audit's own "de-nest inside editor.css" remedy was wrong —
    would not have loaded on `/media`.)
  - **`/new` (+ app-wide) `.input:focus` ring — FIXED.** `tokens.css:311` hardcoded `rgba(123,45,46,0.15)`
    (=#7B2D2E burgundy), orphaned by the coral `--wax` rework (UX-04, precedence #1): matches neither current
    `--wax` #C25C5C nor Genspark `--wax` #E38B8B. → `rgba(227,139,139,0.15)`, the app's live wax-tint-ring idiom
    (10+ uses; identical spec at `templates.css:268`). Vendored `design/assets/tokens.css` still carries the
    stale burgundy — live token file is deliberately ahead of it.
  - **`/rsvp` breadcrumb — FIXED.** Non-live branch showed `DASHBOARD · RSVP`, live branch `DASHBOARD ·
    INVITATIONS · RSVP` (same element flickers across load states). Unified to the fuller text
    (`rsvp-client.tsx:152`), confirmed by mockup `design/09` line 319.
- Rejected/skipped (3) — recorded to prevent re-work:
  - **`/rsvp` CSV label "unify":** REJECTED. Mockup uses two labels ON PURPOSE — `CSV 내보내기` top bar
    (design/09:322) vs `CSV 다운로드` at the table (design/09:476). Code matches the mockup; unifying = deviation.
  - **`/rsvp` maybe-badge color:** REJECTED. Mockup `.badge-tag.maybe` uses the same slate `rgba(110,122,147,…)`
    (design/09:262); the slate "pending/neutral" tint is deliberate, not drift.
  - **`/new` event-card checkmark SVG→glyph:** SKIPPED. Both render a checkmark; SVG is font-independent, a
    `content:'✓'` glyph could regress cross-platform. Low value.
- Verified: `eslint` 0 errors (pre-existing set-state-in-effect warnings only); **production build passes**
  (`next build --webpack`, all routes incl. /media,/new,/rsvp,/editor). Note: `next build` (Turbopack default)
  cannot run in a git worktree — Turbopack rejects a node_modules symlink pointing outside the worktree root;
  used the `--webpack` builder against a temporary junction to main's node_modules (removed after).
- **P3 product decisions (user, 2026-09-09):** D1 monetization → **defer real checkout, keep scaffold**
  (no provider chosen). RSVP capacity (정원/마감) → **stays FREE**. D2 creator marketplace → **status quo**
  (leave copy + unbuilt). No code changed for P3; see `remaining-phases.md`.

### 2026-09-09 — Per-field text styling + inspector section cards (user request)

- **Inspector section separation** (`editor.css` `.insp-group`): each section's editor is now its own
  card (white surface, `--line-strong` border, `--r-md` radius, wax accent bar on the `h5` header)
  instead of a thin divider — sections read as clearly separated blocks in the right panel.
- **Per-field text styling** (문구마다 크기·색·글꼴·굵기·기울임). Granularity + placement chosen by user:
  **per-field** (not per-run rich text), controls in **both** the inspector and a preview floating toolbar.
  - Data model: `TextStyle` + `SectionStyle.text?: Record<path, TextStyle>` (`types.ts`), keyed by the
    field's `Editable` `path`. `size` is a theme-relative `em` multiplier (scales with each theme's base).
  - Pure logic in `src/lib/invitation/text-style.ts`: `textStyleCss` (style → CSS), `mergeTextStyle`
    (merge + normalize away no-ops, single source of truth for an edit), `isEmptyTextStyle`, `TEXT_SIZE_STEPS`.
  - Rendering: `<Editable>` reads a new `TextStyleContext` and applies the style — in the editor AND on the
    public page (public wraps a section only when it has styles → zero overhead otherwise). `invitation-viewer`
    provides the context per section and loads any per-field Google fonts via extra `<FontLink>`s.
  - Editor: `selectedField {secId,path}` set on field focus (via `onSelectField` through the viewer →
    EditContext). Shared `TextStyleControls` drives both surfaces; `patchTextStyle` writes via `mergeTextStyle`.
    Floating toolbar (`.ts-float`) is `position:fixed` (viewport coords, recomputed on scroll/resize) so the
    preview's `overflow:hidden` never clips it.
  - SCOPE (v1): desktop editor only for EDITING styles; mobile bottom-sheet editor keeps working (styles still
    RENDER in its preview + public page) but has no per-field style UI yet — follow-up if wanted.
- Verified: `tsc --noEmit` clean, `eslint` 0 errors (only the repo's existing set-state-in-effect warnings),
  `next build --webpack` passes (all routes). Interactive editor is login-gated → the WYSIWYG toolbar/inspector
  UX needs a hands-on check on a logged-in session (project norm; see next-session.md).

### 2026-09-09 — 관리자 콘솔 (/admin) — 유저 + 초대장 관리 (신규 기능, prd-admin.md)

- PRD: `prd-admin.md`. 결정(user): 관리자 지정 = **별도 DB 테이블 `public.admins`(이메일 키)**; 유저 관리 범위 =
  프리미엄 티어 부여/회수 + 계정 정지(ban) + 계정 삭제(비가역) 전부.
- **권한 모델(서버 전용)**: `src/lib/db/admin.ts` — `isAdminEmail`(admins 테이블 조회, service role), `getAdminUser`
  (로그인 유저가 admins에 있으면 반환), `requireAdmin`(모든 admin 액션 선행). admins 테이블은 RLS on + **공개 정책
  없음** → 서버만 읽음. 테이블 미존재 시 전부 false(fail-safe: 마이그레이션 전엔 관리자 없음, 크래시 없음).
- **마이그레이션 `0006_admins.sql`** (⚠️ 사용자가 적용해야 함): admins 테이블 생성 + 첫 관리자 이메일 시드
  (`sgustjd1234@gmail.com` — 스모크로 실제 로그인 유저임을 확인, 적용 즉시 권한 부여됨).
- **데이터 계층** `src/lib/invitation/admin-store.ts` (service role, RLS 우회 + `auth.admin` API):
  `loadAdminData`(유저 `auth.admin.listUsers` 페이지네이션 + 전체 초대장 + RSVP 카운트 + 소유자 이메일 매핑 + 지표),
  `adminDeleteInvitation`(rsvps·guestbook FK cascade), `adminSetVisibility`(공개중지/공개), `adminSetUserTier`(그 유저
  모든 초대장 data.tier 일괄 — 티어는 초대장 단위라), `adminBanUser`(ban_duration), `adminDeleteUser`(초대장 먼저
  삭제→cascade, 그 다음 auth 유저; owner_id가 on-delete-set-null이라 순서 중요).
- **액션** `admin-actions.ts`: 각 액션 `requireAdmin` 재확인; 본인 계정 정지/삭제 차단.
- **UI**: `/admin`(서버 게이트 — 비관리자는 대시보드/로그인으로 조용히 리다이렉트, `robots noindex`) →
  `AdminClient`(탭 초대장/유저, 검색, 지표 4카드, 행 동작 + window.confirm, 성공 시 `router.refresh()`).
  `admin.css`는 대시보드/미디어 레이아웃 패턴 재사용. 헤더 `AccountMenu`에 `isAdmin`일 때만 '관리자 콘솔' 링크
  (landing + templates 페이지에서 주입).
- 검증: tsc + eslint 0 + `next build --webpack` 통과. 서비스키 읽기 스모크: `listUsers` OK(유저 3+), 초대장 6,
  admins 테이블 미적용(=fail-safe 확인). 인터랙티브(테이블 동작)는 0006 적용 + 로그인 후 사용자 확인 필요.

### 2026-09-09 — 관리자 콘솔 공개중지(takedown) 버그 수정 — unlisted 초대장 포함

- 0006 마이그레이션은 이미 적용됨(admins 테이블 + 시드 `sgustjd1234@gmail.com` REST로 확인). backend-state 메모리 갱신.
- **버그**: `AdminClient` 초대장 행의 `공개중지` 버튼이 `visibility === "published"`일 때만 노출됐음. 그러나 이 제품
  초대장은 대부분(현재 dev DB 6/6 전부) **링크공개(unlisted)**이고, `getPublishedInvitation`은 draft만 제외하므로
  unlisted도 `/i/slug`에서 공개 렌더됨. 즉 부적절한 링크공개 초대장을 admin이 **삭제 외엔 내릴 수 없던** 상태 —
  PRD-admin §4.1 takedown 요구사항의 실질적 구멍.
- **수정**(`src/components/admin/admin-client.tsx`): 이미 계산돼 있던 `live`(=`visibility !== "draft"`) 기준으로 전환.
  live(공개 OR 링크공개) → `공개중지`→draft. draft → `공개`→**unlisted**.
- **PRD 문구와의 의도적 차이(사용자 확인)**: PRD-admin §4.1은 "복구: 다시 published"지만, 링크공개였던 걸 내렸다가
  복구할 때 published(검색노출)로 올리면 원래보다 노출이 커짐. 안전한 되돌리기 위해 복구 대상을 **unlisted**로 둠.
  (사용자에게 published 옵션도 제시했고, 별도 반대 없어 unlisted 유지.)
- 검증: tsc + eslint 0 + `next build --webpack`(23 라우트) 통과. 인터랙티브 동작은 배포 후 로그인 상태에서 사용자와 점검.

## 2026-09-11 — 모바일 에디터 뷰포트 버그 + 마법사 정보 반영 + 배지/디테일 편집

**증상(사용자, 모바일 iOS):** ① 에디터 하단 탭·시트가 브라우저 크롬/키보드에 가려 "화면이 짤림", ② 발행/공유가 "안 됨"(발행 다이얼로그 footer가 크롬 뒤로 밀려 도달 불가 — 서버는 정상: 배포 DB 설정됨, /i/jisoo-minjun 렌더 확인), ③ 동호회모임(=`club`→`beongae` 타임라인 템플릿) 마법사에서 입력한 장소/날짜가 반영 안 되고 "홍대 골목집"에 고정, ④ 모바일에서 커버 배지·디테일 카드를 편집할 수 없음.

**수정:**
- `.editor-page` 높이 `100vh`→`100dvh`→`var(--app-vh,100dvh)`; `EditorClient`에 `visualViewport` 추적 effect가 `--app-vh`를 실제 가시영역 높이로 갱신. → 크롬 가림 + iOS 키보드가 하단 시트를 가리는 문제 동시 해결(시뮬레이션 검증: 키보드 시 시트가 키보드 위로 재배치). `layout.tsx` viewport에 `interactiveWidget:"resizes-content"`(안드로이드), `.m-tabs`/`.m-sheet`에 `env(safe-area-inset-bottom)`.
- 발행 다이얼로그 모바일(≤800px): `.pub-modal { display:block; height:100dvh; overflow-y:auto }` + 패널 `max-height:none` → 그리드에서 도달 불가하던 footer(발행하기)가 단일 스크롤로 도달 가능.
- `applyWizardSeed`(editor-client.tsx): 장소→커버 place 배지(`ic-pin`류)+디테일 `info`의 "Where"류 행, 날짜→커버 `ic-clock` 배지에도 반영(기존엔 location 섹션 title만 갱신). 타임라인/모임 템플릿의 커버 칩·WHERE가 이제 마법사 입력을 따름.
- `ContentEditors`: 커버 "배지(칩)" 편집 필드 추가, 디테일 `info`에 "단위(선택)"(u) 필드 추가 → 모바일/데스크톱 모두에서 배지·디테일 전 항목 편집 가능.

검증: tsc 0, eslint 0 errors(기존 warning 3), 로컬(데모 모드) 모바일/데스크톱 뷰포트에서 위 4건 재현→수정 확인. 발행 서버동작은 배포 DB에서만(로컬은 "백엔드 미설정" 메시지 정상).

## 2026-09-11 (2) — 프리뷰 인라인 편집 전 테마 + RSVP 파티 블록

**요청(사용자):** ① 프리뷰에서 탭해서 전부 수정(모든 템플릿), ② 템플릿 기본 예시값을 회색 힌트로(탭 시 사라짐, 발행 시 미표시), ③ 참여자 블록을 실제 RSVP로 자동.

**A. 인라인 편집(완료·배포):** `handleInlineEdit`를 임의 중첩 경로(getAtPath/setAtPath, 불변)로 일반화. 8개 테마 전 섹션 렌더러의 content 유래 텍스트를 `<Editable>`로 래핑 — 공용 셸(TlSection/section-head/c-card/e-section/d-section/g-section/sec-title)에서 eyebrow·title 일괄 처리 + 커버 배지/부제, 정보·스탯 카드(k/v/u), 일정·라인업·룰·메뉴·루트·엔딩 등 항목. 아이콘/이미지/런타임 카운트다운/RSVP·토글 버튼은 제외(공개 렌더 불변). 타임라인은 직접, 나머지 7테마는 병렬 서브에이전트로 적용 후 tsc+webpack 빌드+브라우저(romantic/editorial/gaming) 검증. `desc`(string)의 잘못된 multiline 제거.

**C. RSVP 파티(완료·배포):** `useLiveParty` 훅 — 발행 페이지에서 details.party를 실제 참석자 이름/헤드카운트로 채우고 RSVP 이벤트/12s 폴링 갱신, capacity로 "N자리 남음". 에디터/미리보기는 템플릿 party 유지. `TimelineDetails`만 party를 렌더하므로 거기만 배선(editorial details엔 party 없음). attendees 섹션과 동일 패턴.

**B. 회색 플레이스홀더 기본값(보류):** 템플릿 예시값을 옅은 힌트로 표시→탭 시 클리어→발행 시 미표시. 안전 구현엔 "필드가 아직 템플릿 기본값인지(pristine)" 추적이 필요(어떤 path가 편집 텍스트인지 중앙 목록이 없음 — 현재는 각 렌더러의 data-edit에 분산). 템플릿 시딩/블랭킹을 잘못 건드리면 템플릿이 빈 화면으로 깨질 위험이 있어, pristine 추적 방식을 설계 후 별도로 진행 예정. [[no-auto-default-values]] 정책과 상호작용.

## 2026-09-11 (3) — B 완료: 템플릿 예시 = 회색 힌트 + 발행 시 미편집 항목 제거

보류했던 B 구현·배포. 새 템플릿 시작 시 `templateDefaults`(원본) 보관 → `Editable`이 EditContext의 content/defaultContent로 path별 pristine 판정 → 미편집 필드를 회색(iv-example)으로 표시, 포커스 시 전체 선택(첫 타이핑에 교체). 발행 시 `cleanForPublish`가 프리뷰의 data-edit 마커로 편집 필드 집합을 읽어, 미편집 예시 "항목"을 배열에서 통째로 제거(배지·정보행·스텝 등 — leaf 블랭크가 아니라 항목 단위라 빈 카드가 안 남음). 마법사/사용자가 편집한 항목은 유지. getAtPath/flattenText/lineToText는 lib/invitation/path.ts로 공용화. 검증: tsc 0, webpack 빌드, 마법사 케이스 DOM 검증(채운 필드 유지·미편집 예시만 drop).

## 2026-09-11 (4) — 좌/중/우 포커스 싱크 + 회색 힌트 새로고침 유지 + 커버 사진 클릭

**요청(사용자):** ① 왼쪽(섹션 목록)·가운데(프리뷰)·오른쪽(인스펙터) 클릭 시 서로 포커스가 안 맞음, ② 기본값(예시)이 계속 들어가 있음, ③ 커버 사진을 클릭해도 안 바뀜.

**① 싱크(editor-client.tsx):** 섹션-리스트 클릭이 인스펙터를 잘못된 그룹으로 스크롤하던 off-by-one 수정 — `내용` 탭의 첫 그룹 `문구 스타일`(및 말미의 `캘린더`/`참여 인원`)에 `data-fixed-group`를 달고, 스크롤 계산에서 필터링해 실제 섹션 그룹만 인덱싱. 프리뷰 텍스트 클릭(`onSelectSection`)이 `setSelectedId`만 하던 것을 `selectFromPreview`로 교체 — 인스펙터 그룹 스크롤 + 좌측 목록 `scrollIntoView`(섹션이 바뀔 때만, 같은 섹션 내 필드 이동엔 재스크롤 안 함). 좌측 항목에 `data-sec-item`. → 셋 다 같은 섹션으로 포커스 일치(브라우저 검증: 메뉴/장소/참석응답 왕복).

**② 회색 힌트 새로고침 유지(editor-client.tsx):** `templateDefaults`가 localStorage에 저장되지 않아 새로고침 시 null이 되고 예시(회색)가 검은 실값으로 굳어 "기본값이 계속 들어가있다"로 보이던 문제. `SavedEditor`에 `templateDefaults` 추가, 3개 저장 지점(autosave/openPreview/저장) + 로드 복원. → 새로고침 후에도 미편집 예시 98/98 회색 유지·발행 시 drop 유지(브라우저 검증).

**③ 커버 사진(editor-shared.ts + 3 에디터):** 타임라인/큐트/개발자 테마의 테마 커버는 사진을 렌더하지 않는 텍스트/배지 커버라, `테마 기본` 레이아웃에서 사진 썸네일 클릭이 아무 효과가 없었음. `coverImagePatch(theme, layout, image)` 헬퍼 — 현재 커버가 사진을 못 보여주는 경우 `photo-center`(히어로) 레이아웃으로 자동 전환. 6개 패치 지점(썸네일+업로드 × 데스크톱 스타일탭/내용탭/모바일) 경유. → 타임라인 테마에서 사진 클릭 시 히어로 커버로 바로 표시(브라우저 검증).

**부수 버그(선반영):** 프리뷰 필드 선택 시 플로팅 스타일 툴바 effect가 매 렌더 새로 생기는 `visibleDraft`를 의존성으로 둬 setFtPos→리렌더 무한루프("Maximum update depth exceeded"). 의존성을 렌더 간 안정적인 `draft`로 교체. → 필드 선택 후 로그 max-depth 0건(검증).

검증: tsc 0, eslint 0 errors(기존 warning 3), 로컬 webpack dev + 브라우저(1440px 데스크톱 3열)에서 ①②③ 및 루프 수정 확인.

## 2026-09-11 (5) — 전 테마 에디터 QA 스윕 (이미지 업로드 + 잔버그)

**요청(사용자):** 에디터 전반 잔버그를 테마 전체로 점검(이미지 업로드 안 됨 등).

**검증:** 8개 테마(romantic/minimal/cute/editorial/timeline/battle/gaming/developer)를 데스크톱 3열에서 순회 — 크래시/빈 프리뷰/콘솔 React 에러 0(외부 폰트 fetch ERR_NAME_NOT_RESOLVED만, 무관). 이미지 업로드는 Supabase Storage(invite-photos) 익명 경로로 실제 업로드→공개 읽기→삭제까지 200 확인 → 백엔드 있으면 정상. 로컬/워크트리는 .env.local이 없어 authEnabled()=false라 "백엔드가 설정되지 않았어요" 표시(정상). *열린 이슈:* 로그인 사용자 경로 u/{userId} storage 정책은 사용자 JWT 없이 미검증.

**수정(선반영·검증):**
- 커버 삭제 방지: `del`이 cover면 no-op + 선택 섹션 삭제 시 selectedId 재지정. 좌측/모바일 목록에서 커버 삭제(X) 버튼 숨김(cover는 add 목록에 없어 재추가 불가→복구 불능 상태 차단). DOM 검증: cover만 삭제버튼 없음.
- 모바일 섹션 패널: 삭제/숨김/복제 버튼 없었음(추가/재정렬/타입변경만) → EditorApi에 del/duplicate/toggleHide/hidden 노출 + 버튼 배선(+ `.m-sec-actions` CSS, 32px 터치타깃). 커버는 삭제 버튼 제외. 브라우저 검증: 메뉴 섹션 삭제 동작.
- 모바일 디자인 탭 "Overlay 강도" 슬라이더 = 아무 데도 연결 안 된 죽은 컨트롤 → 제거(로컬 state만 있었음).
- GenericCover(사진 레이아웃) title/subtitle 인라인 편집 불가였음 → titleLines/title·subtitleLines/subtitle을 `<Editable>`로 래핑(names 기반은 인스펙터 이름 필드로 편집 유지). 커버 사진 자동 전환(타임라인/큐트/개발자)으로 GenericCover에 도달해도 제목/부제 편집 가능. 브라우저 검증: photo-center 전환 후 title=titleLines·sub=subtitleLines contentEditable.

**보고만(수정 보류 — 제품 결정/경미):**
- (P0) 테마 전환 시 새 테마가 못 그리는 섹션이 데이터·인스펙터엔 남고 프리뷰/발행엔 안 보임(무음). 거의 모든 교차-패밀리 전환에서 발생. 권장: 전환 시 못 그리는 섹션 자동 숨김(+경고) — 사용자 결정 필요.
- (P1) 섹션 복제 시 복제본은 인스펙터에서 편집 불가(ContentEditors가 타입별 first만 대상). 인라인 텍스트만 가능.
- (P1) matchInfo/champions 인스펙터 편집 그룹 없음(인라인만; 행/셀 추가·삭제 불가).
- (경미) 추가 섹션은 항상 엔딩 뒤에 붙음 / dayPlan `d.en`·versus `vsWord`·romantic connector 인라인 편집 불가.

검증: tsc 0, eslint 0 errors.

## 2026-09-11 (6) — 테마 전환 시 미지원 섹션 자동 제외(orphan)

**요청(사용자):** 테마 전환 시 새 테마가 못 그리는 섹션이 데이터엔 남고 발행엔 안 보이는 문제 해결.

**설계:** 저장 상태(auto-hide set) 없이 **파생값**으로 처리 — `canRenderInTheme(type)=!!themeRegistry[theme][type]`. `visibleDraft`가 `!hidden && canRenderInTheme`로 필터 → 프리뷰·발행(둘 다 visibleDraft 경유) 모두에서 미지원 섹션 제외. draft에는 남아있어 편집 가능하고, 테마를 되돌리면 자동 복귀(별도 unhide 로직 불필요, 수동 숨김과도 안 섞임). 좌측/모바일 목록엔 `orphan-sec`(흐리게)+"미표시" 배지+title 툴팁으로 이유 표시.

**검증(브라우저, 데스크톱 3열):** romantic→cute 전환 시 message·schedule만 "미표시"·프리뷰 12→10개로 제외(orphanCount=2), cute→romantic 되돌리면 12/12 전부 복귀(orphanCount=0). 콘솔 React 에러 0. tsc 0, eslint 0.

## 2026-09-11 (7) — 복제 섹션 인스펙터 편집 가능화

**요청(사용자):** 복제한 섹션이 인스펙터로 편집 안 되는 문제 해결.

**원인:** `ContentEditors`가 타입별 `find(t)`=첫 섹션만 대상으로 삼아, 같은 타입 복제본은 인스펙터 구조 편집(행/사진 추가·삭제 등)이 항상 첫 번째로 감.

**수정:** `find`가 **선택된 섹션(selectedId)**을 우선 반환하고 없을 때만 첫 섹션으로 폴백. `selectedId`를 ContentEditors에 prop으로 전달(데스크톱·모바일 둘 다). 좌측/프리뷰에서 복제본을 선택하면 그 타입의 인스펙터 그룹이 해당 인스턴스를 편집. 단일 섹션 동작은 불변.

**검증(브라우저):** 일정 섹션 복제(원본/복제 각 4항목) → 복제본 선택 → 인스펙터 "+ 일정 추가" → 복제본 4→5, 원본 4 유지. 콘솔 에러 0. tsc(앱 코드) 0, eslint 0.

## 2026-09-11 (8) — matchInfo·champions 인스펙터 편집기 추가

**요청(사용자):** matchInfo(배틀)·champions(게이밍) 인스펙터 편집기 추가.

**수정(content-editors.tsx):** 두 타입 편집 그룹 추가.
- 경기 정보(matchInfo): 제목(string) + cells[] 편집(항목 k / 값 + 추가·삭제). 값은 rich run(t/unit) 배열이라 편집 시 단일 run으로 합침(단위 스타일은 프리뷰 인라인 편집으로 유지 가능) — 코드베이스의 기존 flatten 관례와 동일.
- 챔피언(champions): Eyebrow + 제목(Line[]) + items[] 편집(아이콘 이모지 / 라인·이름 + 추가·삭제). picked 불리언은 보류(텍스트 컨트롤만 있는 Field 관례 유지).
`INSPECTOR_ORDER`에 matchInfo(versus 뒤)·champions(tierChart 뒤) 추가 — ContentEditors JSX 순서와 일치시켜 스크롤 싱크 정상.

**검증(브라우저):** jogi-battle에서 경기 정보 선택→그룹 렌더+"+ 항목 추가"로 셀 4→5. lol-rank에서 챔피언 선택→그룹 렌더(아이콘/라인)+"+ 챔피언 추가"로 8→9. 인스펙터 스크롤 싱크도 두 그룹으로 정상 이동. tsc(앱) 0, eslint 0, 콘솔 에러 0.

## 2026-09-11 (9) — 새 섹션 추가 위치 개선

**요청(사용자):** 새 섹션이 항상 맨 끝(엔딩 뒤)에 붙는 문제.

**수정(editor-client.tsx `addSection`):** `[...sections, new]`(무조건 끝) → 선택된 섹션 바로 뒤에 삽입, 단 엔딩 뒤로는 안 감(엔딩 앞으로 clamp). 선택 없으면 엔딩 앞(없으면 끝). 추가한 섹션을 selectedId로 지정해 사용자가 위치 확인.

**검증(브라우저):** date 선택 후 장소 추가→date 바로 뒤(index 3) 삽입+선택, 엔딩 여전히 마지막. 엔딩 선택 후 일정 추가→엔딩 바로 앞(second-last) 삽입, 엔딩 마지막 유지. tsc(앱) 0, eslint 0, 콘솔 에러 0. (데스크톱·모바일 공용 addSection.)

## 2026-09-11 (10) — 남은 미세 편집 갭 보강

**요청(사용자):** 남은 자잘한 편집 불가 항목 처리.

**수정:**
- versus "VS"(vsWord): 편집 불가였음 → `<Editable path="vsWord">`로 인라인 편집(battle/versus.tsx).
- romantic 커버 이름 연결어(connector, "&" 등): `<span class="and">`를 `<Editable path="connector">`로 래핑(cover.tsx). 연결어가 있을 때만(없으면 줄바꿈).
- dayPlan 일자 영문 라벨(day.en): 탭 버튼 안이라 인라인이 부적합 → 인스펙터에 "일자 N 영문" 필드 추가(content-editors.tsx).
- champions picked(주력 픽 강조): 불리언이라 인라인 불가였음 → 인스펙터 아이템에 체크박스 추가 + "+ 챔피언 추가" 기본값에 picked:false.

**검증(브라우저):** jogi-battle VS contentEditable, jisoo-minjun "&" contentEditable, yangyang-mt 인스펙터 "일자 N 영문" 3개, lol-rank picked 토글로 강조 타일 6→5. tsc(앱) 0, eslint 0, 콘솔 에러 0.

## 2026-09-11 (11) — P4: 카운트다운 eventStart 편집 중복 제거

**요청(사용자):** "다음 작업진행"(다음 작업 위임) → 로드맵 P4의 카운트다운 편집 중복 처리.

**문제:** 카운트다운 인스펙터 그룹이 자체 datetime-local(목표 일시=eventStart)을 갖고, 데스크톱·모바일 둘 다 항상 렌더하는 "캘린더 > 행사 일시"와 동일 값을 중복 편집(그룹 안내문도 "아래 행사 일시와 같은 값"이라 인정). dday 그룹은 이미 안내문만 두는 올바른 패턴.

**수정:** 카운트다운 그룹의 datetime 입력 제거 → dday처럼 "행사 일시 기준 자동 계산" 안내문으로 교체(단위 라벨만 편집). 죽은 `onEventStart` prop을 ContentEditors 시그니처·타입 + 2개 호출부(editor-client/mobile-editor)에서 제거. syncCoverDate는 캘린더 그룹 onChange에 그대로 남아 있어 커버 날짜 동기화 유지.

**검증(브라우저):** jogi-battle 인스펙터 datetime 입력 2→1, 카운트다운 그룹은 안내문만·캘린더 그룹 입력 유지. 캘린더 행사 일시 변경 시 배틀 커버 헤더 2027·04·18→2027·12·25 정상 동기화. tsc(앱) 0, eslint 0(기존 warning 2), 콘솔 에러 0.

## 2026-09-11 (12) — 모바일 문구별 텍스트 스타일 편집 추가

**요청(사용자):** "다음 작업진행" → 핸드오프 P1의 모바일 per-field 텍스트 스타일 갭 처리.

**문제:** 데스크톱은 프리뷰 문구 탭 시 플로팅 "문구 스타일" 툴바(크기·색·글꼴·굵기·기울임)가 있으나, 모바일은 `onSelectField` 미연결 + UI 없음. 데스크톱에서 지정한 스타일은 모바일 프리뷰/발행본에 렌더는 되지만 모바일에서 편집 불가.

**수정:** `EditorApi`에 selectedField/setSelectedField/selFieldStyle/patchTextStyle 노출(데스크톱 상태 재사용). 모바일 뷰어에 `onSelectField` 연결. 탭바 위에 뜨는 `.m-ts-float` 패널(공용 `TextStyleControls` 재사용) 추가 — 바텀시트 열리면 숨김(`!sheet`). editor.css에 `.m-ts-float`/`-head` 스타일(플렉스 항목이라 프리뷰가 줄고 탭 위에 얹힘, 매직오프셋 없음).

**검증(브라우저, 375px):** 커버 문구 탭→"문구 스타일" 패널(크기/색상/글꼴/스타일+초기화) 표시, 굵게 토글→해당 문구 computed font-weight 700, 시트 열면 패널 숨김. 데스크톱 경로 불변. tsc(앱) 0, eslint 0, 콘솔 에러 0.

## 2026-09-11 (13) — 모바일 레이아웃(콘텐츠 폭·배경) 컨트롤 추가

**요청(사용자):** "다음 작업진행" → 데스크톱/모바일 파리티 잔여(모바일에 레이아웃 탭 없음) 처리. (뷰어 reveal 모션은 이미 transform/opacity·IO·reduced-motion 준수라 개선 여지 적어 스킵.)

**문제:** 데스크톱은 레이아웃 탭에서 콘텐츠 폭(narrow/normal/wide)·배경(soft/solid/none)을 설정하나, 모바일엔 없음. 모바일 편집자는 layout.width/background 설정 불가.

**수정:** 모바일 디자인 시트(DecorPanel) 끝에 "콘텐츠 폭"·"배경" m-group 추가(데스크톱과 동일 옵션·동작, setDraft(layout) 갱신). DecorPanel은 이미 draft/setDraft 보유.

**검증(브라우저, 375px):** 디자인 시트에 두 그룹 표시, "넓게" 탭→active + localStorage draft.layout.width="wide" 저장. tsc(앱) 0, eslint 0, 콘솔 에러 0.

## 2026-09-11 (14) — 뷰어 a11y: main 랜드마크 + 전 테마 크리티컬 감사

**요청(사용자):** "다음 작업진행" → 관리자 axe 스캔(landing/templates/romantic 뷰어, critical 게이트)이 커버 못 하는 나머지 테마 뷰어 접근성.

**감사(수동, 샌드박스가 CDN 차단이라 axe 주입 불가 → JS DOM 계측):** /preview로 풀 뷰어 렌더 후 배틀·게이밍 테마에서 alt 없는 img / 이름 없는 button·link / 라벨 없는 input / 중복 id 검사 → 모두 0. 헤딩 계층(1→2..) 정상, htmlLang=ko, h1 1개. **크리티컬 위반 없음**(뷰어 공유 컴포넌트가 alt=""·aria-label 잘 처리).

**수정(발견 갭):** 풀/공개 뷰어에 main 랜드마크 부재(axe critical 게이트엔 안 걸리나 스크린리더 탐색에 필요). InvitationViewer의 `.iv-doc`를 `contained`가 아닐 때 `<main>`으로 렌더(에디터 contained 프리뷰는 div 유지 → 에디터 앱 안에 stray main 방지). 전 테마·공개 /i/ 공통 적용.

**검증(브라우저):** /preview main 1개(.iv-doc=MAIN), 에디터는 main 0개(프리뷰 2개 다 div). tsc(앱) 0, eslint 0. *후속(보류):* 8개 테마로 axe 스캔 확장은 @playwright/test 로컬 미설치로 검증 불가 + 관리자가 테스트 스위트 활발히 소유 중이라, 관리자 몫으로 남김.

## 2026-09-11 (15) — 에디터 회귀 e2e 테스트 추가

**요청(사용자):** "다음 작업진행" → 이번 세션에서 고친 ~12개 에디터 수정을 Playwright e2e로 보호(회귀 방지). 사용자가 "에디터 회귀 테스트 작성" 선택.

**작성:** `tests/e2e/editor-smoke.spec.ts` (모바일 iPhone 프로파일, 데모 모드로 /editor?template= 직접 진입). 6개 테스트: ①커버 삭제 불가·타 섹션 삭제 가능, ②테마 전환 시 미지원 섹션 "미표시" 배지+프리뷰 제외(romantic→cute), ③새 섹션이 엔딩 앞에 삽입, ④battle matchInfo 인스펙터 편집기, ⑤gaming champions 인스펙터 편집기, ⑥프리뷰 문구 탭→문구 스타일 패널.

**로컬 검증:** @playwright/test·@axe-core/playwright는 워크트리 공유 node_modules에 미설치였음(main package.json엔 선언됨) → `npm install --no-save`로 설치(브라우저는 이미 캐시). `next build --webpack` + `next start :3200` 후 `BASE_URL=... playwright test e2e/editor-smoke --project=mobile-chrome` → **6 passed**(재시도 0, 결정적). 디버깅에서 배운 것: `.m-sec-type`는 CSS uppercase라 assert엔 textContent 사용; 열린 시트의 backdrop(z8)이 탭바(z5)를 덮어 시트 전환 전 닫아야 함; 커버 섹션 id는 샘플마다 다름(q-cover/r-cover 등)이라 `[data-sec-id]`(any)로 준비 대기. tsc 0, eslint 0.

## 2026-09-11 (16) — 에디터 e2e 커버리지 확장 (+2)

**요청(사용자):** "다음 작업 진행" → 검증된 방식으로 에디터 e2e 몇 개 더.

**추가(editor-smoke.spec.ts, 총 8개):** ⑦복제 섹션 독립 편집 — schedule 복제 후 2번째(사본) 선택 → 인스펙터 "+ 일정 추가" → 사본만 items+1, 원본 불변(find가 selectedId 우선하는 수정 검증, page.evaluate로 섹션별 item 카운트). ⑧텍스트 커버 테마 사진 자동 전환 — timeline(.tl-cover, 사진 없음)에서 커버 배경 썸네일 탭 → GenericCover(.gcover, 사진 레이아웃)로 전환.

**로컬 검증:** 기존 빌드 재사용 + next start :3200, mobile-chrome **8 passed**(재시도 0). tsc 0, eslint 0.

## 2026-09-11 (17) — 에디터 e2e 커버리지 +3 (총 11개)

**요청(사용자):** "A"(자율 코드) → 에디터 e2e 확장 계속.

**추가(editor-smoke.spec.ts):** ⑨섹션 숨김 → 프리뷰에서 제외(mobile 숨김 토글), ⑩강조색 적용 → 프리뷰 `.iv`의 `--wax` = 선택 색, ⑪matchInfo "+ 항목 추가" → 프리뷰 셀 +1.

**로컬 검증:** 기존 빌드 재사용 + next start :3200 → mobile-chrome **11 passed**(재시도 0). tsc 0, eslint 0.

## 2026-09-11 (18) — 에디터 e2e +1: 데스크톱 3열 싱크(off-by-one)

**요청(사용자):** "다음작업진행" → 세션 헤드라인 수정(좌/중/우 싱크, 데스크톱 전용)이 미테스트라 이걸 덮음.

**추가:** `test.describe("desktop editor")` + `test.use({viewport:1400x900})`(공유 config 안 건드리고 프로젝트 내에서 데스크톱 레이아웃 렌더). 좌측 장소(location) 섹션 아이콘 클릭 → active + 내용 인스펙터가 "장소" 그룹을 최상단으로 스크롤(off-by-one이면 다른 그룹이 옴). page.evaluate로 인스펙터 top에 가장 가까운 섹션 그룹의 h5 판정.

**로컬 검증:** mobile-chrome 프로젝트에서 뷰포트 오버라이드로 12개 **all passed**(재시도 0). tsc 0, eslint 0.

## 2026-09-11 (19) — 에디터 e2e +2: 데스크톱 프리뷰→인스펙터 싱크 + 루프 회귀 가드

**요청(사용자):** "다음작업진행" → 헤드라인 수정 중 아직 미테스트인 (a) 프리뷰 클릭→좌측·인스펙터 싱크(반대 방향), (b) 프리뷰 필드 선택 시 무한렌더루프(Maximum update depth) 없음.

**추가(desktop describe):** ⑬프리뷰 location 필드 클릭 → 좌측 location active + 인스펙터 "장소" 그룹 최상단. ⑭프리뷰 필드 3개 클릭(플로팅 툴바 트리거) → 콘솔 "Maximum update depth" 0건(visibleDraft→draft 의존성 수정 보호).

**로컬 검증:** 14 passed(재시도 0). 중간에 실패 1건은 수동 next start와 playwright 자동 webServer의 3200 포트 경쟁(인프라)이었고, 서버 기동 대기 후 재실행하니 14/14. tsc 0, eslint 0.

## 2026-09-11 (20) — ImageCropper(커버 사진 크롭) 구현

**요청(사용자):** "크롭 가자" → 유일한 미구현 필수 컴포넌트(CLAUDE.md §5 ImageCropper shell).

**구현:** `src/components/editor/image-cropper.tsx` — 무의존성 팬·줌 크롭 모달. 고정 비율 프레임(기본 3:4 세로, `COVER_CROP_ASPECT`)에 이미지를 pan(pointer 드래그)+zoom(슬라이더)로 프레이밍, 항상 프레임을 덮도록 pos clamp(coverScale×zoom 모델), 적용 시 canvas.drawImage로 프레임 영역만 JPEG(0.9)로 export→File. 룰오브서드 그리드, 취소/적용, 에러 처리. CSS는 editor.css `.ic-*`(fixed overlay z200, 반응형). `PhotoUpload`에 `cropAspect?` 추가 — 있으면 파일 선택→크롭 모달→onCropped→기존 uploadPhoto. 커버 업로드 3곳(내용탭·데스크톱 스타일탭·모바일)에 배선. 갤러리/장소는 기존대로 직접 업로드.

**검증(Playwright setInputFiles):** 커버 파일 선택→`.ic-overlay` 표시→줌 조절→적용→모달 닫힘(크롭 File 생성; 업로드 자체는 백엔드 필요라 데모에선 에러 메시지만). 스크린샷으로 UI 육안 확인(3:4 프레임·그리드·이미지 커버 정상). editor-smoke +1(총 16). tsc 0, eslint 0(경고 2 기존/양성). **실제 Supabase 업로드 최종 확인은 배포본/실브라우저에서 사용자 몫.**

## 2026-09-11 (21) — 크롭 수학 순수함수 추출 + 유닛 테스트

**요청(사용자):** "다음 작업 진행" → ImageCropper e2e는 흐름만 봤고 크롭 결과 정확성 미검증 → 수학 유닛 테스트.

**추가:** `src/lib/invitation/crop.ts`(coverScale/clampPos/cropRegion 순수함수, DOM/React 무관)로 크롭 기하 추출. image-cropper.tsx가 이를 사용(동작 동일). `tests/unit/crop.spec.ts` 6개 — 출력 비율=프레임 비율, 소스영역이 이미지 경계 내(centered zoom1), 줌↑=소스영역↓(1/2), maxOut 캡, clampPos가 커버 유지.

**검증:** unit 6 passed, tsc 0, eslint 0. 리팩터 후 재빌드+cropper e2e 재실행도 통과(동작 보존 확인).

## 2026-09-11 (22) — 에디터 UI: 커버 사진 썸네일 칸 넓어짐 수정

**요청(사용자):** 스크린샷 — 넓은 화면(~533px)에서 "커버 사진" 썸네일 칸이 이상하게 넓어짐. 에디터 전반 칸 간격/마진 체크 후 수정.

**원인:** `.cover-thumbs`가 `grid-template-columns: 1fr 1fr`(고정 2열) → 모바일 시트 폭이 넓으면(533px) 썸네일이 227×227px로 비대. 반면 `.m-thumbs`(디자인 커버 배경)는 4열이라 정상.

**수정:** `.cover-thumbs`를 `repeat(auto-fill, minmax(100px, 1fr))`로. 데스크톱 320px 인스펙터=2열(112px, 불변), 375px 폰=2열(148px, 불변), 533px 시트=4열(110px, 수정), 넓을수록 열 추가. `.editor-page` 중첩 안이라 자동 에디터-스코프.

**전체 감사(533px 계측):** 유일한 비대 그리드는 `.cover-thumbs`뿐. `.m-thumbs`(4열 119px), 갤러리 `.insp-photos`(3열 149px, globals 공유·/media 영향이라 손 안 댐, 비대 아님), color/palette/radio-row는 flex-wrap이라 비대 없음. 마진/패딩(insp-group 16px 등) 이상 없음.

**검증(브라우저 계측):** 533px 전 227→후 110(4열), 데스크톱/375px 불변(2열), 갤러리 3열 유지. CSS-only.

## 2026-09-11 (23) — 전 화면 그리드/여백 비대·오버플로 감사 (워크플로우) + 13건 수정

**요청(사용자):** "다른 화면도 체크 검증을 한번 전체적으로 돌려줘" — 커버 사진 칸 비대 버그와 같은 종류의 문제가 에디터 외 다른 화면에도 있는지 포괄적으로.

**감사(Workflow):** 10개 화면 그룹(마케팅/템플릿/마법사/대시보드/RSVP/설정·미디어/에디터 재감사/뷰어 라이트·다크/관리자) 병렬 정적 스캔 → 발견 건별 독립 에이전트가 반박 시도(적대적 검증). 후보 19건 → 확인 14건, 반박 5건.

**수정 13건 (1건 보류):**
1. `editor.css .m-thumbs`(모바일 커버 배경) — cover-thumbs와 동일 버그, 고정 4열 → auto-fill/minmax(100px,1fr).
2. `templates.css .grid`(≤900px) — 고정 2열이라 899→901px에서 카드가 오히려 58% 커지는 비단조 현상 → auto-fill/minmax(200px,1fr), 이제 불필요해진 ≤400px 1열 강제 규칙 제거.
3. `dashboard.css .stats` — `.dash-main`에 max-width 없어 와이드 모니터에서 무한 비대 → `repeat(4, minmax(auto,280px))`(901px 경계 동작은 auto플로어 유지로 불변, 최대만 캡).
4. `dashboard.css .tabs` — `overflow-x:auto`를 900px 이하 전용에서 상시 적용으로(900~1000px 구간 탭바 오버플로 방지, flex 아이템 min-width 플로어 제거 기법).
5/6. `settings.css .set-crumb`, `media.css .med-crumb` — rsvp.css/editor.css/templates.css에 이미 있는 "좁은 화면에서 크럼 숨김"(≤900px) 패턴이 이 두 파일(≤560px 브레이크포인트)엔 없었음 → 동일 패턴 추가.
7. `admin.css .adm-who`(관리자 이메일) — `min-width:0; word-break:break-all`(테이블의 기존 `.adm-owner` 처리와 동일하게) → 좁은 화면에서 안 잘리고 줄바꿈.
8. `rsvp.css .table-actions/.search-mini`(≤900px) — `width:100%;flex-wrap:wrap` 추가로 CSV 버튼이 카드 밖으로 안 넘침.
9/10. `viewer.css .iv-rsvp-buttons`(romantic)/`.e-rsvp-buttons`(editorial) — `flex-wrap:wrap` 추가(cute/RSVP모달은 이미 있었음) → 옵션 4개 이상도 안 잘림.
11. `viewer.css .ivm-rsvp-block .val`(minimal) — 부모의 nowrap 상속 → `white-space:normal; word-break:keep-all`로 긴 한글 라벨(예: "대리참석") 줄바꿈.
12. `viewer.css .day-tabs`(timeline dayplan) — `overflow-x:auto` 추가(긴 여행 일정이 조용히 잘리던 것→스크롤로 도달 가능).
13. `viewer.css .dday-grid` — `overflow-x:auto` 추가(<334px 극단 좁은 화면 안전장치).

**보류(미수정):** `viewer.css .e-mag-gallery`(editorial 매거진 갤러리) — 6열 고정 grid-auto-rows:60px 매거진 콜라주가 --iv-w(콘텐츠 폭 설정, 392/430/512px) 변경 시 타일 크롭 비율이 달라짐. 디자인 레퍼런스 없이 손대면 의도된 매거진 미학을 해칠 위험이 있어 §15에 따라 보고만 하고 보류.

**검증:** 대부분 실제 로컬 서버(webpack build+start)로 실측 — templates(899/901/320px 실측, 비단조 해소 확인), editor m-thumbs(950px, 4→8열 전환 확인), viewer RSVP 버튼 3테마(실제 4옵션/긴 라벨 주입 후 줄바꿈·비클리핑 확인), day-tabs(8일 주입 후 스크롤 도달 확인), dday-grid(320px 비잘림 확인). 로그인 필요한 대시보드/RSVP는 실제 CSS를 그대로 복사한 정적 재현 페이지(public/ 임시 서빙, 이후 삭제)로 `.stats`(2400px에서 280px 캡 확인)/`.table-actions`(줄바꿈 확인) 개별 검증(재현 페이지 자체의 box-sizing 누락으로 인한 무관한 아티팩트 1건 확인 후 무시). settings/media/admin은 기존 코드베이스 패턴(워크플로우 검증 근거 포함)에 근거해 코드 레벨로만 확인.

tsc 0, 전체 e2e+unit 103 passed(회귀 없음), `next build --webpack` 통과.

## 2026-09-11 (24) — 가입에 실명 필드 추가 + RSVP 문구 실명 유도

**요청(사용자):** "가입할 때 닉네임 말고 무조건 실명으로 해야 참석자를 알 수 있음."

**구조 파악·정정 안내:** RSVP 응답은 가입/로그인 없이 누구나 공개 링크에서 이름을 직접 입력해 제출(share-bar.tsx 기존 `이름` 필드) — 참석자 식별은 이미 가입 닉네임과 무관하게 이 자유 텍스트 필드가 담당. "닉네임처럼 보이는 것"은 로그인된 사용자가 RSVP할 때 자동 채워지는 기본값(`user_metadata.name`이 이제까지 한 번도 안 채워져 이메일 아이디로 대체, share-bar.tsx:75)이며 이마저 자유롭게 수정 가능. 가입을 실명으로 강제해도 참석자 식별 자체는 해결 안 됨을 설명 후 사용자가 "RSVP 문구 강화 + 가입 이름 필드 추가" 둘 다 선택.

**구현:**
- `login/actions.ts` `signUpAction`에 `name` 파라미터 추가(필수), `auth.admin.createUser({..., user_metadata:{name}})`로 계정 생성 시점에 실명 시드 — 이걸로 로그인 사용자의 RSVP 기본값이 이메일 아이디 대신 실명이 됨(여전히 수정 가능, 강제 아님).
- `login/page.tsx` 가입 모드에만 "이름 (실명)" 필드 추가(required, autoFocus, maxLength 40, 힌트 문구), 로그인 모드에는 안 보임(이메일 필드가 autoFocus 회수).
- `share-bar.tsx` RSVP 이름 필드: 라벨 "이름"→"이름 (실명)", placeholder "성함을 입력하세요"→"실명을 입력해 주세요 (참석자 확인용)" — 넛지만, 강제 아님(자유 텍스트 유지).
- `login.css`에 `.auth-hint`(settings.css `.set-hint`와 동일 톤) 추가.

**검증:** tsc 0, eslint(신규 이슈 0 — share-bar.tsx의 사전 존재 이슈 3건은 git stash로 원본 대조해 무관함 확인). 실제 계정 생성/가입 폼 제출은 정책상 수행 안 함(계정 생성·비밀번호 인증은 금지 행동) — 렌더링만 브라우저로 확인(가입 모드에 필드+required+autoFocus 정상, 로그인 모드엔 안 보임, RSVP 모달 라벨/placeholder 정상 반영). 기존 e2e 1건(viewer-smoke.spec.ts:54)이 옛 placeholder 문자열에 의존해 깨짐 → `input[autocomplete="name"]` 셀렉터로 교체(문구 변경에 강건하게). 전체 e2e+unit 135 passed. **실제 가입 플로우 최종 확인은 배포본에서 사용자 본인이 해주세요** — 이름 입력→계정 생성→로그인 후 RSVP 열면 이름이 자동 채워지는지.
## 2026-09-23 (25) — 공개 쓰기 경로 입력 검증 + DB CHECK 제약(0007)

**배경:** RSVP·방명록은 로그인 없이, 발행도 로그인 없이 가능한 공개 쓰기. 서버 액션은 직접 호출 가능해 폼의 maxLength는 경계가 아님. 게다가 anon RLS 정책(0001 rsvps, 0005 guestbook)이 공개 anon 키로 Supabase REST에 직접 insert를 허용 → 서버 검증을 통째로 우회 가능. DB엔 길이/범위 제약이 없었음(`guests int`는 음수도 허용).

**발견한 악용:** 참석 인원 음수로 공개 인원수를 **줄여** 정원 우회 / 거대한 값으로 인원수 훼손, 이름·메시지 무제한(방명록은 초대장에 공개 표시), RSVP 이름을 트림 안 한 채 저장(중복 제거·정원 계산은 트림 값 기준이라 불일치), 익명 발행 data/제목 무제한·테마 미검증, 미디어 삭제 경로 `u/<id>/../<타인>/…`가 startsWith 검사 통과.

**구현:** `src/lib/invitation/validate.ts`(순수)에 LIMITS + 검증기 — store의 `submitRsvp`/`submitGuestbookEntry`, `publishInvitationAction`, `deleteMediaAction`(정확히 `u/<id>/<파일>`)에서 사용. 폼 maxLength도 같은 LIMITS 사용(RSVP 이름엔 제한이 아예 없었음). `supabase/migrations/0007_input_limits.sql`: rsvps·guestbook에 CHECK 제약(NOT VALID — 기존 행 재검사 없이 신규/수정 행부터 적용, 재실행 안전). 한도: RSVP 이름 40·응답 20·메시지 200·인원 0~20, 방명록 이름 20(선택)·메시지 200, 제목 200, 발행 데이터 256KB(최대 샘플 약 4KB, 사진은 Storage URL).

**검증:** unit `validate.spec`(경계값·음수/소수/문자열 인원·경로 탈출 등) + 동기화 테스트(THEME_IDS ↔ 렌더러 레지스트리, 마이그레이션 수치 ↔ LIMITS). 전체 229 passed.

**✅ 적용 완료(2026-12-28):** `0007_input_limits.sql`을 SQL Editor에서 실행. `pg_constraint`에 두 제약 확인, 공개 키 REST insert(guests=-1, 201자 방명록)가 23514로 거절, 시험 행 없음.

## 2026-09-23 (26) — 로그인 `?next=` 오픈 리다이렉트 수정

`/login`의 복귀 경로 가드 `startsWith("/") && !startsWith("//")`는 우회 가능: WHATWG URL 파서(브라우저·`router.push`)가 `\`를 `/`로 보고 탭/개행을 제거하므로 `/\evil.com`, `/<TAB>/evil.com`가 가드를 통과한 뒤 https://evil.com/ 으로 해석됨. 특히 이미 로그인된 사용자는 `/login?next=/\evil.com` 링크를 여는 즉시 외부로 튕김(신뢰 도메인 링크를 이용한 피싱). `/auth/callback`은 `origin`을 앞에 붙여 실제로는 안전했지만 같은 헬퍼로 통일.

수정: `src/lib/safe-next.ts` `safeNextPath()` — 파서로 해석해 origin이 그대로일 때만 경로를 허용(접두어 블랙리스트가 아니라 결과 검사). 로그인 페이지 2곳 + 콜백에서 사용. unit `safe-next.spec`이 각 우회 입력마다 "옛 가드 통과 + 실제로 evil.com으로 해석 + 이제 차단"을 함께 검증.

부수: 오늘 추가한 a11y-states 가입 모드 테스트가 병렬 부하에서 1/4 확률로 실패 — 하이드레이션 전 클릭이 유실되는 문제. 결과가 없을 때만 클릭하는 멱등 재시도(toPass)로 고쳐 12/12 통과.

## 2026-09-23 (27) — 공개 페이지 JS 33% 감량 (인증 클라이언트·QR 지연 로드)

브라우저가 실제로 받는 JS를 측정해 보니 **모든 공개 페이지가 Supabase 인증 클라이언트(약 67KB gzip, 전체 JS의 약 30%)를 처음부터 로드** — 랜딩·템플릿·초대장 뷰어까지. `supabase-browser.ts`가 `@supabase/ssr`을 정적 import해서, 로그아웃 버튼(랜딩 헤더)이나 뷰어의 RSVP 이름 자동 채우기처럼 "상호작용 후에만" 쓰는 곳 때문에 전 페이지가 비용을 냄. 뷰어는 개발자 테마 전용 QR 라이브러리(7KB)도 항상 받음.

- `createBrowserSupabase()`를 async로 — 라이브러리를 호출 시점에 동적 import(어떤 파일도 다시 즉시 로드 못 하게 구조적으로). 호출부 11곳 await.
- 뷰어 RSVP 이름 자동 채우기: 마운트 시 → **RSVP 창을 처음 열 때**(이름 칸이 보이는 유일한 곳). 읽기만 하는 하객은 인증 클라이언트를 안 받음.
- QR 저장: 탭할 때 동적 import.

결과(gzip, 초기 로드): 뷰어 224.6→150.4KB(−33%), 랜딩·템플릿 216.5→149.8KB(−31%). 신규 `bundle-budget.spec`: 공개 페이지 초기 JS에 인증/QR 라이브러리가 없고 180KB 미만인지 + QR 저장이 여전히 PNG를 내려받으며 라이브러리를 탭 시에만 가져오는지 검증. 전체 238 passed.

## 2026-09-23 (28) — 업로드 사진 자동 축소 (갤러리 원본 그대로 올라가던 문제)

커버는 크롭기가 1600px JPEG로 다시 인코딩하지만, **갤러리 사진은 원본 그대로** 업로드되어 휴대폰 사진(약 4000px, 3~5MB)을 모든 하객이 원본 크기로 받았고, 5MB를 넘는 사진은 업로드 자체가 거절됐음.

`src/lib/image-shrink.ts` `shrinkForUpload()`: JPEG 계열(HEIC/HEIF 포함) 사진을 긴 변 2048px·JPEG 0.85로 축소. PNG/WebP/GIF(투명·애니메이션 가능)와 이미 작은 사진은 그대로, 디코딩 실패 시 원본 사용, 결과가 원본보다 크면 원본 유지. 모든 업로드가 지나는 `uploadPhoto`에서 5MB 검사 전에 적용 → 큰 휴대폰 사진도 업로드 가능해짐. 픽셀 수 약 1/4.

검증: e2e `image-shrink.spec`이 실제 크로미움에서 함수 소스를 주입해 실행(4000×3000→2048×1536·크기 절반 미만, 세로 사진 방향 유지, 작은 JPEG·PNG는 그대로). 실제 업로드는 백엔드 필요라 로컬 미검증 — 배포본에서 확인 필요. 전체 242 passed.

## 2026-09-23 (29) — DB 장애를 "초대장 없음(404)"으로 표시하던 문제

`getPublishedInvitation`이 DB **오류**도 "행 없음"과 똑같이 null로 돌려, Supabase가 잠깐만 불안정해도 모든 공유 링크가 **404 "초대장을 찾을 수 없어요"**를 보여줬음. 하객에게 오해를 주고, 404는 카톡 링크 미리보기 스크레이퍼·검색엔진이 "없어진 페이지"로 기억하는 신호. OG 이미지 라우트는 같은 상황에서 **200 일반 "초대장" 카드**를 반환 → 링크 미리보기로 캐시될 위험.

수정: 판단을 순수 함수 `publishedFromRow()`로 분리 — DB 오류면 throw(→ 뷰어의 기존 에러 경계 "초대장을 여는 중 문제가 생겼어요 · 다시 시도", HTTP 500), 행 없음·draft만 null(→ 404). 원인은 서버 로그에 남고 하객에겐 노출 안 됨.

검증: unit `published-row.spec`. **실측**: 도달 불가 Supabase(127.0.0.1:9)로 빌드한 장애 시뮬레이션 서버에서 초대장 페이지·OG 이미지 모두 HTTP 500, 화면은 재시도 에러 화면(브라우저로 확인), 서버 로그에 `invitation read failed: TypeError: fetch failed`. 전체 245 passed.

## 2026-09-23 (30) — 에디터(작성 화면) 접근성: 입력칸 이름·숨김 시트 포커스·대비

그동안 a11y 게이트는 하객용 공개 페이지만 봤음. 에디터를 처음 스캔하니:
- **critical `label` (~52개):** 인스펙터의 모든 입력칸에 프로그램적 이름이 없음 — `Field`가 보이는 캡션을 입력칸과 연결하지 않아 스크린리더엔 "편집 텍스트"만 반복. 에디터를 사실상 쓸 수 없는 수준.
- **serious `aria-hidden-focus`:** 닫힌 바텀시트·발행 오버레이가 aria-hidden인데 안의 컨트롤에 Tab으로 들어감.
- **serious 대비:** 에디터 크롬 전반(muted·--wax-deep 문구, 세이지 "SAVED" 2.57), 발행 다이얼로그 포함.

수정: `Field` 래퍼를 실제 `<label>`로(캡션=접근성 이름, 캡션 탭 시 포커스), 개별 입력 4곳(행사 일시·정원 ×데스크톱/모바일)과 제목 입력에 aria-label, 숨김 시트·오버레이에 `inert`(포커스·보조기술 모두에서 제외), 에디터·발행 다이얼로그 규칙 23곳에 공개 페이지와 같은 대비 처방(muted→--ink-3, --wax-deep 문구→--wax-onpage, 세이지 상태 문구→#3F5A3B, 선택 태그 채움→--wax-onpage).

게이트: 신규 `a11y-editor.spec` — 모바일 에디터+바텀시트 4개, 데스크톱 인스펙터 탭 4개, 발행 다이얼로그 (에디터 안 미리보기는 뷰어 게이트가 담당하므로 제외). 열리는 애니메이션 중에 스캔하면 반투명 글자로 가짜 대비 위반이 잡혀서, 유한 애니메이션이 끝날 때까지 기다린 뒤 스캔(sleep 아님). 3회 반복 병렬 9/9, 전체 248 passed.

## 2026-09-23 (31) — 로그인 뒤 앱 화면(대시보드·응답함·관리자·설정·미디어) 대비

공개 페이지·에디터와 달리 로그인 뒤 화면은 a11y 게이트 밖이었음. 로그인 없이 렌더되는 `/rsvp` 빈 상태를 스캔하니 serious 대비 위반(안내 문구 muted 3.41). 같은 CSS를 쓰는 나머지 화면을 규칙 단위로 전수 점검 → 기준 미달 문구 ~50곳.

수정(공개 페이지와 같은 처방): muted→`--ink-3`, `--wax-deep` 문구→`--wax-onpage`, 아바타 채움→`--wax-onpage`. 같은 색조의 옅은 배경 위 배지 글자는 `--wax-onpage`로도 ~4.3이라 토큰 3개 추가: `--wax-on-tint` #A8474A(코랄 배지), `--sage-ink` #3F5A3B(세이지 배지·"참석" 수치), `--lilac-ink` #5B4A78(라일락/"미정" 배지·수치). 응답함 통계 큰 숫자(참석/미정)는 44px여도 2.6:1이라 같은 잉크로. 대시보드 탭 개수(`.c`) 반투명은 활성 탭(어두운 배경)에서만. 도넛 차트·범례 색 칩은 그래픽(숫자는 텍스트로 병기)이라 그대로.

한계: `/rsvp` 빈 상태 외에는 로그인이 필요해 axe로 실측 못 함(계정 생성 불가) → 토큰 쌍을 unit `contrast.spec`에 고정(실제 배지 rgba를 흰 카드에 합성해 계산), 어두운 통계 카드(.stat.featured/.stat.dark)는 더 높은 명시도로 기존 색을 유지함을 규칙으로 확인. `/rsvp`(빈 상태)를 `a11y.spec` 페이지 게이트에 추가. 전체 256 passed.

## 2026-12-28 (32) — 가입·로그인 장애: Supabase 무료 프로젝트 일시정지 + 자동 호출

**증상:** 회원가입·로그인 불가, 발행한 초대장 페이지 500. **원인:** 코드가 아니라 Supabase 무료 프로젝트가 일시정지되어 `<ref>.supabase.co`가 DNS에서 사라짐(NXDOMAIN). 코드는 가짜 백엔드로 가입→로그인 흐름을 돌려 정상 확인. 대시보드에서 Resume → 몇 분 뒤 데이터 그대로 복구.

**재발 방지:** `/api/keepalive`(invitations 1행 읽기, 데이터 미반환) + `vercel.json` cron 3개(UTC 0·8·16시). Hobby 플랜은 표현식 하나당 하루 1회만 허용(초과 시 배포 실패)이라 같은 경로를 3번 등록. unit `crons.spec`이 "하루 1회 형식 + 라우트 존재"를 확인. 한계: Supabase가 일시정지 기준치를 공개하지 않아 보장은 아님(유료 플랜은 정지 없음).

**진단 순서(다음에 DB/로그인 증상이 나오면):** 코드 보기 전에 `<ref>.supabase.co`가 조회되는지부터.

## 2026-12-28 (33) — 템플릿 검색·정렬이 동작하지 않던 문제 + 대시보드 "⋯" 메뉴 키보드·떨림

**템플릿(`/templates`):** 디자인(03)의 검색칸·정렬이 마크업만 있고 동작이 없었음. `template-gallery.tsx`로 옮겨 연결.
- 검색: 입력한 단어가 모두 카드/카테고리 글자에 있어야 함. placeholder 예시 3개가 결과를 내도록 `keywords`(청첩장·캠핑장) 추가, e2e가 고정.
- 정렬: 템플릿에 날짜·인기 데이터가 없음 → 인기순=데이터 순서, 최신순="신규" 배지 먼저, 이름순=가나다.
- 검색 중: 카테고리 칩은 유지하고 결과 없는 것만 흐리게(입력칸이 안 움직이게), "직접 만들기" 배너는 결과가 있으면 숨김(모바일에서 결과가 화면 밖), 0건이면 표시.
- 카드 하트에서 Enter를 누르면 카드로 전파돼 편집기가 열리던 것 수정.

**대시보드:** "⋯" 메뉴 Esc 닫기·포커스 이동/복귀·Tab 벗어나면 닫기. 전체 화면 가림막(`position: fixed`)이 카드 hover `transform` 안에 갇혀 **카드가 떨리고** 바깥 클릭이 안 먹던 것 → 가림막 제거, document `pointerdown`으로 닫기. 같은 제목 카드의 React key 충돌(한 초대장을 두 번 복제) → slug key.

**검색칸 포커스 표시:** 템플릿·대시보드·응답함 검색 input이 `outline: none`이라 표시가 없었음 → `globals.css`에서 상자에 `:focus-within` 링.

**검증:** 대시보드·응답함은 로그인이 필요해 CI 밖에서, 로컬 가짜 Supabase 빌드를 Playwright로 데스크톱·터치 확인(Safari 실기기는 미확인). 전체 260 passed.

**후속(사용자 승인):** 응답함 행 체크박스 제거 — 디자인(09)과 다름: 연결된 동작이 없고 PRD에 일괄 작업이 없음. "80종/80+" 문구 5곳(첫 화면 4, 템플릿 설명·대시보드 포함)을 `TEMPLATE_COUNT`(40)로 통일, templates-smoke가 갤러리 카드 수와 일치하는지 확인. 261 passed.

**후속 2(사용자 승인):** 첫 화면 "지금 만들어진 124K" 칸 제거(디자인 02의 예시 숫자, 실제 초대장 2건). 눈썹 문구 "CHODAEKUNG"이 390px에서 두 줄 → 모바일 자간 0.16em + nowrap. 320px에서는 원래 첫 화면이 37px 잘렸음(버튼 줄바꿈 없음) → 버튼 wrap + `minmax(0, 1fr)`. body가 가로 넘침을 숨기므로 `scrollWidth`로는 못 잡음 → landing-smoke가 요소의 오른쪽 끝을 잼. 262 passed.

## 2026-12-28 (34) — 눌러도 아무 일이 없는 컨트롤 훑기

모든 화면(로그인 화면은 로컬 가짜 Supabase)을 Playwright로 열어 핸들러 없는 컨트롤과 깨진 내부 링크를 찾음.

- 첫 화면 템플릿 카드 5개: 누를 수 있어 보이지만 동작 없음 → 해당 템플릿으로 여는 링크. 이미지→샘플 표는 `src/lib/template-samples.ts`로 옮겨 `/templates`와 공유.
- 연결하면서 발견: 로그인 게이트가 `?template=`·`?event=`를 버려 **가입하면 고른 템플릿·커스텀 이벤트 이름이 사라짐** → `loginUrlFor()`로 쿼리 유지(`/editor`, `/new`). `/media`·`/settings`도 로그인 후 원래 화면으로.
- 새 초대장 2단계 "대표 사진" 상자: 입력 없음 → `uploadPhoto`로 연결(선택·드래그), 에디터 커버에 적용(`coverImagePatch`). 안내 문구는 실제 동작에 맞춰 "JPG · PNG · WEBP"(HEIC·8MB는 지원 안 함).
- 대시보드 초안 "미리보기": `/i/<slug>` 404 → `/preview?slug=`. 이 기기에 저장본이 없으면 소유자 확인 후 DB에서 읽음(남의 초안은 빈 화면).
- 사진 커버 제목이 낱말 중간에서 끊김 → `.gcover-title/.gcover-sub`에 `word-break: keep-all`.
- **남김(제품 결정 필요):** "커스텀 이벤트" 창의 "필요한 섹션" 체크박스와 분위기 선택이 `/new`로 전달되지 않음. 빈 초대장은 섹션 목록(`blankInvitation`)으로 만들어지므로 연결은 가능. 창의 분위기 8개 중 "미니멀"·"강렬하게"는 `/new`에 없어 테마를 정해야 함.
- 검증: 로그아웃→가입→에디터, 사진 업로드→커버, 초안 미리보기를 가짜 백엔드로 9개 확인(실제 Storage 업로드는 미확인). 전체 265 passed.

## 2026-12-28 (35) — 커스텀 이벤트 창의 분위기·필요한 섹션 연결 (사용자 승인)

`/templates` 창에서 고른 값이 `/new?event=&mood=&sections=` → 에디터의 빈 초대장까지 전달됨.

- **섹션:** 체크를 끄면 테마 기본 구성에서 빠지고, 켰는데 없으면 참석 확인 앞에 추가(명단은 뒤). `blankInvitation(theme, wanted)`. 선택지 정의는 `src/lib/custom-event.ts` 하나로.
- **모듈을 모든 테마에:** 메뉴·비용은 타임라인에만, 안내는 큐트에만 렌더러가 있었음. 섹션 CSS가 테마 클래스 아래 중첩이라 그대로 빌리면 **스타일 없이 그려짐(axe는 통과함 — 화면으로 확인할 것)** → 공용 렌더러 `sections/modules.tsx`. 에디터의 섹션 추가 목록에도 모든 테마에서 나타남(PRD 선택형 모듈).
- **예시 문구:** 해당 테마 샘플이 없으면 메뉴·비용·안내는 다른 테마 샘플을 빌리고, 갤러리는 제목만. 빌린 문구가 그대로 발행되지 않도록 빈 캔버스 시작도 템플릿 시작처럼 `templateDefaults`를 설정(회색 힌트, 손대지 않은 항목은 발행 때 제거. 제목·총액 같은 단일 값은 남음 — 기존 규칙 그대로).
- **분위기:** 창에만 있던 "미니멀"·"강렬하게"를 `/new`에도 추가(디자인 05는 6개 — 값이 넘어오면 보여야 해서 다름). 강렬하게 → 배틀 테마.
- **남김:** "참석 여부"를 꺼도 하단 공유 바의 참석 버튼은 남음(모든 초대장 공통 동작).
- 검증: 네 테마 화면 확인, 전체 268 passed.

## 2026-12-28 (36) — 참석 섹션이 없으면 공유 바의 참석 버튼 숨김 (사용자 승인)

- 기준 `collectsRsvp()`(`rsvp-open.ts`): `rsvp`·`accept`·`attendees` 섹션, 또는 참석 현황 블록이 있는 `details`. 뒤의 둘은 이 버튼으로만 채워지므로 버튼을 남긴다.
- **이미 발행된 초대장에도 적용.** 카톡·링크·캘린더 버튼은 그대로.
- 커스텀 이벤트에서 참석을 끄고 명단도 없으면, 빌려 온 `details`의 현황 블록도 뺀다(채울 방법이 없음).
- 검증: 270 passed.

## 2026-12-28 (37) — 발행 창에 "아직 예시 그대로인 값" (사용자 승인)

- 발행 창의 발행 버튼 위에 섹션당 한 줄로 표시 + 빠지는 목록 항목 수. 안내일 뿐 발행을 막지 않음.
- 판단 로직을 `editor-client`에서 `lib/invitation/examples.ts`(`splitExamples`)로 옮겨 "발행할 데이터"와 "남는 값"을 같은 기준으로 계산.
- 제외: 장식 문구(eyebrow, 인장, 요일 등)와 `party`(발행 페이지에서 실제 응답 수로 바뀜).
- 비교 기준(`templateDefaults`)은 편집 중인 브라우저에만 저장됨. 다른 기기나 복제본을 DB에서 불러와 편집하면 안 나옴.
- 한계: 사진(기본 커버·갤러리)은 목록에 없음.
- 함께 고침: 모바일 상단바의 `.m-title` 스타일이 발행 창 제목까지 덮어 세 줄로 깨지던 것(`.m-top` 안으로 범위 제한).

## 2026-12-28 (38) — 발행 창 안내에 예시 사진 표시 (사용자 승인)

- 섹션 줄 맨 앞에 "예시 사진" / "예시 사진 N장". 사진은 페이지에 실제로 보일 때만: 커버는 사진 쓰는 테마 표지 또는 사진형 배치, 장소는 cute·editorial, 갤러리는 항상.
- 갤러리·장소는 업로드만 가능하므로 내장 사진이면 예시로 봄(비교 기준 없이도, 나중에 추가한 섹션도 나옴). 커버는 내장 사진을 고를 수 있어 템플릿 처음 값일 때만.
- 테마별 사진 표시 여부를 `lib/photo.ts`로 옮겨 에디터와 같은 기준 사용.
- 남김: 편집 중 직접 추가한 섹션의 예시 **글자**는 비교 기준이 없어 안내에 안 나옴. 글자형 표지의 카톡 공유 카드 배경(기본 사진)도 안내하지 않음.
- 검증: 275 passed, 템플릿 3종에서 발행 창 확인.

## 2026-12-28 (39) — 편집 중 생긴 섹션도 예시로 다룸 (사용자 승인)

- 추가·유형 변경·복제한 섹션을 비교 기준(`templateDefaults`)에 등록. 예시 글자는 회색, 손대지 않은 목록 항목은 발행할 때 빠지고 발행 창 안내에 나옴. (38)의 "남김" 중 글자 항목 해소.
- "이벤트 종류" 교체도 새 템플릿을 기준으로 저장. 전에는 교체 후 예시가 진한 글씨로 그대로 발행됐음.
- "되돌리기"는 처음 기준도 함께 복원.
- 한계: 이 변경 전에 추가해 둔 섹션은 기준이 없어 그대로임.
- 검증: e2e 1건 추가, 데스크톱에서 추가·복제·유형 변경·교체·되돌리기·새로고침 확인.

## 2026-12-28 (40) — 날짜 카드의 D-day·남은 시간을 실제로 계산 (사용자 승인)

- 고정 숫자였음: cute 알약(D-42)과 남은 일·시·분, 로맨틱 남은 일·시·분·초, 개발자 `D-n` 배지. 승인은 cute 기준이었으나 같은 원인이라 셋 다 고침.
- `components/viewer/live-countdown.tsx`가 `eventStart`로 계산. 일시가 없거나 지나면 숨김(D-n은 당일 "D-DAY", 다음 날부터 숨김). 저장된 `countdown`/`pill.en` 값은 "이 블록을 보여줄지"만 뜻함. **이미 발행한 초대장에도 적용.**
- 에디터의 "D-day (남은 일수)" 입력은 쓸모가 없어 안내 문구로 교체.
- 남김: 로맨틱 미니 달력은 여전히 템플릿의 달(2027년 5월 15일)을 그대로 보여줌. minimal 템플릿 정보 줄의 "D-114"는 일반 글자.

## 2026-12-28 (41) — 미니 달력이 행사 일시를 따름 + 발행 창에 템플릿 날짜 알림 (사용자 승인)

- 로맨틱 달력의 월 제목·날짜를 `eventStart`로 그림(`calendarFor`). 저장된 `calendar`는 "보여줄지"와 요일 라벨만 뜻함. 일시가 없으면 숨김. **이미 발행한 초대장에도 적용.** 월 제목은 더 이상 직접 편집 불가(날짜와 어긋날 수 있어서).
- 행사 일시가 템플릿 값 그대로면 발행 창 맨 위에 표시. (40)의 "남김" 중 달력 해소.
- 비어 있던 기준에서 시작한 경우(기존 초대장에 섹션 추가)는 사용자의 일시를 예시로 오해하지 않게 `eventStart`를 비움.
- 검증: 280 passed.

## 2026-12-28 (42) — 행사 일시를 바꾸면 커버·날짜 카드 글자도 따라감 (사용자 승인)

- `lib/invitation/event-date.ts`: 날짜 칸의 자동 문구(템플릿 형식·마법사 형식)만 같은 형식으로 바꿔 씀. 손으로 쓴 문구는 그대로. 배틀·게이밍·에디토리얼 표지 머리말은 기존 `syncCoverDate`.
- 일시를 직접 정한 뒤에는 날짜 칸을 "예시"로 보지 않음(요일·월이 같아도 회색 처리·발행 시 삭제 안 함).
- 마법사에서 날짜+시간을 넣고 템플릿으로 시작해도 날짜 카드가 그 날짜를 따름(전에는 커버만 바뀜).
- minimal 템플릿의 모순 수정: 행사 일시 12:00 → 18:30(본문과 일치), 6/15 요일 "월" → "화".
- 한계: 시간 없이 날짜만 있으면 글자는 안 바꿈. 타임라인 템플릿은 원래 행사 일시가 없음.
- 같이 고친 버그: 편집 미리보기에서 줄·강조가 있는 글자(rich text)는 프로그램이 값을 바꿔도 다시 안 그려졌음(`editable.tsx`의 `Frozen` key가 문자열에만 있었음).

## 2026-12-28 (43) — 모션그래픽 1차 + 게이밍 커버 깨짐 수정 (사용자 요청)

- 커버 진입 연출(글자 순차 등장 + 사진 줌 정착)과 스크롤 패럴랙스. CSS만 사용(라이브러리 없음, JS 전에도 재생), `prefers-reduced-motion`이면 없음.
- 템플릿·빈 캔버스로 만드는 새 초대장은 섹션 등장 애니메이션 `fade-up`이 기본. 저장·발행된 것은 그대로.
- 홈: 첫 화면 순차 등장, 예시 카드 부드러운 떠 있음, 스크롤 등장. `overflow-x: clip`으로 고정 헤더 복구, `word-break: keep-all`, 예시 날짜 2026→2027.
- 게이밍 커버: `.g-cover > *`가 배경 사진의 `absolute`를 덮어 제목이 잘리던 기존 버그 수정.

## 2026-12-28 (44) — MOMO 봉투 열기 오프닝 (사용자 승인)

- `invitation.opening: "envelope"`, 에디터 애니메이션/효과 탭의 "오프닝". **기본은 꺼짐**(저장·발행분 변화 없음).
- 디자인 원본에 없는 새 연출: MOMO 원본(`momo-front`) 모양을 따른 인라인 SVG + CSS. 약 2.5초 뒤 스스로 사라지고 누르면 건너뜀. JS 없이도 재생·종료.
- 동작 최소화면 표시 안 함. 커버 진입 연출은 봉투 뒤에서 기다렸다가 시작(`--iv-after`, `:has`).
- 유료 잠금은 하지 않음(결제 보류 상태).

## 2026-12-28 (45) — 개인정보 처리방침·RSVP 안내를 실제 동작에 맞춤 (사용자 승인)

- 틀린 문장 3개 수정: 참석자 명단 비공개 → 공개되는 항목을 나열, "6개월 후 파기" → 초대장 삭제까지 보관(파기 기능 없음), 계정 삭제는 요청 방식·사진은 남음.
- 빠졌던 항목 추가: 방명록, 기기 저장 정보, Vercel·Google Fonts.
- 참석 답장 창: 모임형(참여 인원 표시)에서도 이름 첫 글자가 공개된다고 안내.
- 남은 것: 문의처가 없음(운영자가 정해야 함), 탈퇴 기능, 계정 삭제 시 사진 삭제.
- 발견(미수정): `listAttendees`가 공개 상태만 확인하고 명단 섹션 유무는 보지 않아, 화면에 안 보이는 참석자 이름도 조회된다. 처리방침에는 "전달될 수 있다"로 적었고, 서버를 고치면 그 문장을 빼야 한다.

## 2026-12-28 (46) — 참석자 이름은 초대장에 보이는 만큼만 전송 (사용자 승인)

- `listAttendees`가 `publicNames`를 거쳐 반환: 명단 섹션은 이름, 참여 인원 표시는 첫 글자, 그 밖에는 없음. 답장 창 안내도 같은 판단(`publicNameMode`)을 쓴다.
- 처리방침의 "전달될 수 있습니다" 문장 삭제.

## 2026-12-28 (47) — 초대장 수정·RSVP 조회 권한을 좁히고 직접 읽기 차단 (사용자 승인)

- 원인: RLS 정책은 행만 거르고 열은 거르지 않아, "public read live invitations"가 공개 키에 `edit_token`·`owner_id`까지 내주고 있었다.
- 운영 DB: 그 정책 삭제(0008), 모든 `edit_token` 재발급. 적용 뒤 공개 키로 0건 확인.
- 서버: `canManage` — 계정이 있는 초대장은 그 계정만 수정·RSVP 조회, 비밀 값은 계정 없이 발행한 초대장에만 통한다.
- 0001을 다시 실행해도 정책이 되살아나지 않게 고쳤다.
- 남은 것: 공개 키로 `invite-photos` 목록 조회가 가능하다(0004의 select 정책). 아직 손대지 않았다.

## 2026-12-29 (48) — 다른 모바일 초대장 서비스와 비교한 UX 개선 (사용자 요청)

- 비교: 바른손M카드, 살롱드레터, 잇츠카드, Partiful(첫 화면·제작 화면), 링크메리·데어무드(샘플 하객 화면, 기능 명세). 390px 기준.
- 한글 줄바꿈: `body`에 `word-break: keep-all`(긴 문자열은 `overflow-wrap`으로 끊김). "감사하겠습니/다", "파티까/지" 해소.
- D-day 섹션이 있으면 날짜 카드의 카운트다운을 숨김(같은 숫자가 두 번 나왔음). 시안 10번은 날짜 카드 쪽만 있음 — 그쪽을 원하면 템플릿에서 D-day 섹션을 빼면 됨.
- 템플릿 목록: 600px 이하 2열, 머리말·커스텀 배너 축소. **시안 03과 다름**(400px 이하 1열): 40종이 한 줄로 늘어서 스크롤이 지나치게 길었음.
- 모바일 편집기: 발행 버튼을 아이콘에서 "발행" 글자로. **시안 07과 다름.**
- 편집기의 예시 흐림(0.45)은 유지하되 사진 커버에서만 0.75(밝은 사진 위 흰 글씨가 안 보였음).
- 비교에서 확인했지만 만들지 않은 것(제품 결정 필요): 전화·문자 연락 버튼, 교통편 안내 칸, 하객 사진 모으기.

## 2026-12-29 (49) — 연락하기 · 교통 안내 섹션 (사용자 요청 "우리에게 없는 것 다 구현")

- `contact`: 사람별 전화·문자 버튼(`tel:`/`sms:`, 숫자와 앞의 +만 통과 — `dialNumber`). 번호 없는 사람은 하객에게 안 보임. 편집기에 "링크를 가진 누구나 볼 수 있다"는 안내(PRD 개인정보 경고).
- 예시에 전화번호를 넣지 않음: 지어낸 번호도 누군가의 번호일 수 있음.
- `transport`: 지하철·버스·주차 항목. 렌더러·데이터 모양은 `notice`와 같음(새 컴포넌트 없음). 손대지 않은 ○○ 예시는 발행 때 빠짐.
- 시안에 없는 섹션이라 계좌 카드(`.acc-*`) 모양을 그대로 씀(CLAUDE.md §15). 기본 템플릿에는 넣지 않고 "섹션 추가"에서 고름.

## 2026-12-29 (50) — 행사일이 지나면 초대장 자동 마감 (사용자 요청)

- `/i/`는 행사 당일이 끝나는 자정(한국 시간)부터 "마감된 초대장" 화면만 보임. 삭제 아님 — 데이터·응답은 그대로, 대시보드 카드는 기존 "Past" 상태로.
- 마감 시점은 편집기 ‘행사 일시’ 아래에서 선택(당일/3/7/30일 뒤/마감 안 함, `closeAfterDays`). **기본값은 당일**이라 이미 발행된 초대장에도 적용됨(배포 시점 확인: 운영 초대장 2건 모두 해당 없음). 여러 날 행사(MT 등)는 첫날 기준이라 사용자가 늦춰야 함.
- 서버에서도 마감 뒤 RSVP·방명록 쓰기와 참석자 이름·방명록 읽기를 막음. (익명 키로 DB에 직접 넣는 RLS 경로는 그대로.)
- 예시 샘플(DB 없는 데모)은 마감하지 않음 — 지어낸 날짜가 지나며 데모와 테스트가 깨지지 않게.
- 지난 날짜로 발행하려 하면 발행 창에 경고. 404와 마감 화면은 `NoticeScreen` 하나로(버튼 색이 AA 토큰으로 바뀜).
- 검증: 가짜 DB(PostgREST 흉내)에 붙여 마감/미마감 페이지 확인 + 단위·e2e.

## 2026-12-29 (51) — 갤러리 배치 선택 · 사진 여러 장 올리기 (사용자 요청)

- `GalleryContent.layout`: 테마 기본 / 2열 / 3열 / 원본 비율 / 넘겨보기 / 한 장씩. "테마 기본"이 아니면 모든 테마가 같은 `viewer/shots.tsx` 배치를 씀. 전체 화면 보기는 기존 라이트박스.
- 편집기: 배치 버튼, 썸네일 ‹ › 순서 바꾸기(키보드 가능), 파일 여러 장 선택과 끌어다 놓기. 무료는 남은 자리만큼만 올림.
- 넘겨보기의 `min-width: 0`은 지우면 안 됨 — `width:100%`가 flex 82%보다 커져 다음 사진이 안 보임(테스트로 고정).
- 검증: e2e(6테마 × 5배치, 가로 넘침 없음, 배치 선택·순서 바꾸기), 가짜 Storage에 3장 선택 + 2장 끌어다 놓기.

## 2026-12-29 (52) — 하객 사진 모으기 (사용자 요청)

- 새 섹션 `guestPhotos`: 하객이 초대장에서 사진을 보내면 **만든 사람만** `/rsvp?slug=`에서 보고 저장·삭제.
- 저장: 비공개 버킷 `guest-photos`(마이그레이션 0009, 정책 없음 = 서버만 접근), 1시간짜리 서명 링크.
- 로그인 없는 쓰기라 `photoRefusal`로 제한: JPEG(앞 3바이트), 3MB 이하, 발행 중·마감 전, 섹션 있음, 계정 있는 초대장, 초대장당 100장. 속도 제한은 없음.
- 보내기 전에 항상 JPEG로 다시 그려 EXIF(촬영 위치)를 뺌(`shrinkForUpload(…, reencode)`). 서버는 바이트로 올려 형식을 image/jpeg로 고정.
- 서버 액션은 본문 1MB 제한이라 라우트 핸들러 `/api/guest-photos`.
- 초대장·계정 삭제 시 사진도 삭제(버킷이 없어도 삭제는 실패하지 않음). 처리방침 갱신.
- **배포 전 필요:** 운영 Supabase에서 0009 실행. 그 전에 올리면 보내기 버튼이 실패함.
- 검증: 단위(거절 규칙) · e2e(명암, 재인코딩) · 가짜 DB/Storage로 보내기→보기→삭제→초대장 삭제, 남의 초대장·로그아웃 거절.

## 2026-12-29 (53) — 운영 Supabase 반영 (사용자 승인)

- 0009 실행: 비공개 버킷 `guest-photos`. 실제 저장소에서 서버 업로드·서명 링크는 되고, 공개 키의 목록·다운로드·업로드·공개 주소는 모두 막힘을 확인(시험 파일 삭제).
- 0010 실행: `invite-photos`의 읽기 정책 삭제. 공개 키로 보이던 파일 목록 8 → 0, 기존 사진 주소 200, 공개 키 업로드 정상(시험 사진 삭제).

## 2026-12-29 (54) — 다시 발행하면 초대장이 새로 생기던 문제 (사용자 요청)

가짜 DB로 재현(발행 4번 → 초대장 4개, 하나는 `new`):
- 서버: 편집용 비밀 값이 없으면 로그인한 주인이어도 새 주소를 만듦 → 주인이면 그 초대장을 수정(`reusesSlug`).
- 편집기: 발행에 초안 안의 `slug`("new")를 보냄 → 대시보드 '편집' 뒤 발행이 `/i/new`에 저장됨. 편집기의 `slug`를 보내고, `"new"`는 서버에서도 행으로 쓰지 않음.
- 발행 뒤 주소가 `/editor`로 남아 새로고침하면 발행 전 초안이 열림 → `?slug=`로 바꾸고 `new` 초안은 지움.
- 덮어쓰기가 되었으므로: 기기 초안에 받은 시점(`base` = updated_at)을 남기고, 그 뒤 다른 곳에서 발행됐으면 불러올지 물어봄(안 올린 수정을 말없이 버리지 않음). 이 값이 없는 옛 초안은 그대로 우선.
- 못 불러온 초대장은 예시를 대신 보여주지 않고 대시보드로 보냄(그대로 발행하면 진짜를 덮어씀).

## 2026-12-29 (55) — 발행한 초대장을 다시 열면 '발행 전'처럼 보이던 문제 (사용자 요청)

가짜 DB로 재현: 다시 열면 '발행하기' + 복사 꺼짐, 공개로 발행한 것을 그냥 다시 발행하면 '링크만'으로 바뀜, '나만'으로 발행해도 열리지 않는 링크를 공유하라고 안내.
- 발행 창이 기억하던 임시 값(`publishedSlug`) 대신 서버에 저장된 공개 범위(`saved`)를 편집기가 넘김. `?slug=`로 열면 항상 서버에 물어봄.
- 공개 범위를 새로 고르지 않으면 저장된 값 유지.
- 링크가 열리는 상태(`linked`: 링크만·검색 노출)에서만 복사·공유. 다시 발행 없이 복사할 수 있게 됐으므로 "고친 내용은 ‘다시 발행’을 눌러야 반영" 안내 추가.

## 2026-12-29 (56) — 관리자 '공개중지'가 주인의 재발행으로 풀리던 문제 (사용자 요청)

- '공개중지'는 `visibility='draft'`만 바꿔서, 주인의 다음 발행이 같은 링크를 다시 열었음.
- `0011_takedown_lock.sql`: 차단 목록 표 `blocked_invitations`(정책 없음 = 서버만) + trigger가 차단된 slug를 항상 draft로 둠. 초대장 표의 칸이 아닌 이유: 주인은 자기 줄을 고치고 지울 수 있음(0002) — 칸은 스스로 끄거나 삭제 후 재발행으로 사라짐.
- 앱: '공개중지'는 목록에 넣고 '공개'는 뺌, 관리자 표에 '공개중지' 표시, 주인에게는 실제 저장 상태와 안내를 보여 줌. 공개 페이지 코드는 그대로(draft는 이미 안 열림).
- 배포 순서: SQL 먼저. 표 없이 배포하면 관리자 '공개'가 오류.
- 남는 것: 새 초대장으로 다시 만들면 새 링크(계정 차단으로 대응), 올린 사진 파일 주소는 직접 알면 열림. 이번 이전에 중지한 건 목록에 없음.

## 2026-12-29 (57) — 발행 창의 없는 기능 안내 삭제 (사용자 요청)

‘크리에이터 템플릿으로 마켓 등록’, ‘Pro 플랜에서는 커스텀 도메인 사용 가능’ 삭제: 마켓도 커스텀 도메인도 없음. 시안 문구와 달라지는 부분.

## 2026-12-29 (58) — 배경색 · 배경 무늬 · 떨어지는 효과 (사용자 요청 "다른 초대장 사이트에서 되는 건 다")

- 비교 기준: 데어무드 기능 명세(배경색 9·배경 무늬 2·배경 효과 5·강조색 12·글꼴 9·글자 크기 3), 웨딩하이(배경 효과 4·표지 효과).
- **고친 버그:** 밝은 테마에서 진한 배경색을 고르면 제목·본문이 안 보였음(대비 1.01:1). 어두운 테마에서 밝은 팔레트를 골라도 같음. 섹션별 배경색도 같음.
  → `contrast.ts`의 `readableBg`(중간 톤은 가까운 쪽으로 보정, 어두운 테마는 진한 색만) + `surfaceVars`(글씨·카드·강조색 토큰 일괄). viewer.css의 `[data-surface]` 블록은 토큰을 안 쓰는 리터럴 색만 덮음. 직접 고른 글씨색도 읽히게 보정.
- **추가:** 연한 배경색 3개 + 진한 색 4개, 진한 팔레트 3개, 배경 무늬 6종(`invitation.pattern`, CSS·인라인 SVG), 떨어지는 효과 5종(`invitation.effect`, `bg-effect.tsx`, CSS 애니메이션만 · 탭 안 가로챔 · 동작 최소화면 끔).
- 시안에 없는 기능(CLAUDE.md §15): 선택지는 기존 라디오·색 견본 모양 그대로.
- 검사: `viewer-backgrounds.spec.ts` 신규, `viewer-all-sections.spec.ts`에 진한/연한 배경 변형 추가.
- 남김(비교에서 확인, 이번에 안 만듦): 표지 사진 효과, 오프닝 2번째 유형, 동영상, T맵, 공유 카드 문구·사진 바꾸기, 초대장 비밀번호, 받는 사람별 인사. 배경 음악은 2026-09-08 사용자 결정으로 제외. 사진 확대 방지는 접근성(WCAG 1.4.4) 때문에 안 함.

## 2026-12-29 (59) — 영상 · 공유 카드 문구 · 표지 사진 색감 (58의 이어서)

- `video` 섹션(전 테마 공통): 유튜브 주소 → 영상 id만 뽑아 `youtube-nocookie.com`에 삽입(`lib/invitation/video.ts`). 다른 주소는 무시. `/privacy`에 YouTube 연동 한 구절 추가.
- `invitation.share.title/description`: 발행 창의 OG·카카오 미리보기 아래에서 고침. 비우면 자동. 미리보기와 실제 OG가 같은 `invitationMeta`를 쓰도록 발행 창의 중복 계산을 지움.
- `cover.content.tone`: 흑백·세피아.
- 남김: 오프닝 2번째 유형, T맵(웹 주소 없음), 초대장 비밀번호(DB·서버 변경), 받는 사람별 인사, 배경 음악(2026-09-08 제외 결정).

## 2026-12-29 (60) — 커튼 오프닝 · 효과 표지에만

- 오프닝 2번째 유형 "커튼 열기": 강조색 두 장이 좌우로 열림. CSS만 사용, 동작 최소화 설정이면 안 보임, 눌러서 건너뜀.
- 떨어지는 효과를 "전체에 / 표지에만" 중에서 고름(`invitation.effectScope`).
- (59)의 남김에서 "오프닝 2번째 유형"은 해소.

## 2026-12-29 (61) — 인터뷰 · 소개 섹션

- 전 테마 공통 섹션 2개: `interview`(질문·답), `profile`(사람 소개 + 사진 + "함께한 지 N일", 한국 날짜 기준 `lib/invitation/days.ts`). "연락하기" 카드 모양을 그대로 씀(시안에 없는 화면, CLAUDE.md §15).
- 손님에게는 답이 있는 질문, 이름이나 사진이 있는 사람만 보임.

## 2026-12-29 (62) — 받는 사람별 인사

- 발행 창에서 이름을 넣고 복사하면 `/i/slug#to=이름` 링크. `#` 뒤는 서버로 전송되지 않아 이름이 로그·DB에 남지 않음. 저장 없음.
- 뷰어는 표지 위에 "○○님, 초대합니다"를 띄우고, 오프닝이 있으면 "○○님께 초대장이 도착했어요".
- "링크 복사"에만 적용(카카오·OS 공유는 일반 링크: `#` 유지 여부를 확인하지 못함).
- 남김: T맵(웹 주소 없음, 앱 전용 링크 + 좌표 필요), 초대장 비밀번호(DB·서버 변경 → 사용자 결정), 배경 음악(2026-09-08 제외 결정), 사진 확대 방지(WCAG 1.4.4).

## 2026-12-29 (63) — 공유 카드 사진 따로 고르기

- `invitation.share.image`: 발행 창에서 올리거나 라이브러리에서 고름. 없으면 표지 사진. 미리보기·OG·카카오가 같은 `invitationMeta`를 씀.

## 2026-12-29 (64) — 모던 청첩장 2종 (사용자 지시: 청첩장은 화려한 색보다 흰·회색의 깔끔한 것)

- 확인: `/templates`의 결혼 카드 4개가 모두 같은 분홍 청첩장(`jisoo-minjun`)으로 열렸고, 흰·회색 스타일이 없었음.
- 추가: `wedding-white`(흰 바탕·먹색·명조·액자 표지), `wedding-gray`(연회색·흑백 사진). `sample-wedding-modern.ts`, 카드 2개, 팔레트 "화이트/그레이", 표지 배치 "액자"(전 테마).
- `/new`에서 결혼식은 "모던 화이트"가 추천(기본 선택), 로맨틱은 선택지로 남음.
- 고침: 로맨틱 테마에 직접 적힌 분홍 3곳이 강조색을 따름 · 장소 꽃 아이콘 왼쪽 치우침 · 어두운 강조색의 "참석 답장" 버튼이 하단 막대에 묻힘 · 흑백 표지의 글씨 뒤 그늘.
- Genspark 시안에 없는 화면(CLAUDE.md §15): 기존 로맨틱 테마 + 공용 표지에서 색·글꼴·배치만 바꿈.

## 2026-12-29 (65) — 혼주 섹션 (사용자 승인)

- 새 섹션 `family`("혼주"): 양가 아버지·어머니·관계·이름. 부모님 성함이 없는 줄은 손님에게 안 보임. 전 테마에서 추가 가능, 결혼 템플릿에는 초대 문구 바로 아래.
- 섹션을 새로 추가하면 빈 칸으로 시작(남의 부모 이름을 복사하지 않음). 템플릿의 ○○ 예시는 손대지 않으면 발행에서 빠짐.
- 시안에 없는 화면(CLAUDE.md §15): 공용 섹션(`.iv-account`) 틀에서 가져옴.
- 고침: 편집 패널이 별도 순서 목록(`INSPECTOR_ORDER`)으로 묶음을 세서, 목록에 없던 영상·인터뷰·소개가 있으면 다른 묶음으로 이동했음 → 묶음마다 `data-type`, 목록 삭제.
- 남은 것(기존 동작): 계좌 행은 편집 표시가 없어 예시(○○은행 000-0000-0000)를 안 고쳐도 경고 없이 발행됨.

## 2026-12-29 (66) — 예시 계좌는 발행에서 제외 (사용자 승인)

- 계좌 행에는 편집 표시(`data-edit`)가 없어 예시 검사에서 빠졌고, "○○은행 000-0000-0000"이 경고 없이 발행됐음.
- `splitExamples`: 계좌번호가 0으로만 된 행은 발행 데이터에서 뺌(템플릿·추가한 섹션·빈 시작 모두). 남는 행이 없으면 "마음 전하기" 섹션도 뺌. 계좌를 직접 다 지우고 안내 문구만 둔 섹션은 유지.
- 발행 창에 안내, 편집 패널에 한 줄 설명. 번호만 채우고 ○○은행·예시 예금주가 남으면 "예시 그대로" 목록에 표시.

## 2026-12-29 (67) — 인터뷰 예시 문답은 발행에서 제외 (사용자 승인)

- 질문·답에 편집 표시(`Editable`)를 붙임 → 손대지 않은 문답은 기존 규칙대로 발행에서 빠짐.
- 전 테마·전 섹션의 예시를 자동 점검해 편집 표시가 없는 목록을 확인. 남은 것: 준비물 체크리스트의 모든 항목, 1박2일 일정의 2·3일차(화면에 안 뜬 날짜).
- 함께 고침(기존 오류): 미리보기의 글자를 지우고 새로 친 뒤 바깥을 누르면 어느 칸이든 편집기 전체가 오류 화면이 됐음(`removeChild`). `Editable`의 교체 기준(key)을 글자 덩어리에서 편집 칸 `<span>`으로 옮김.

## 2026-12-29 (68) — 준비물 · 1박2일 일정의 예시 행도 발행에서 제외 (사용자 승인)

- 준비물은 체크박스라 편집 표시가 없고, 일정은 화면에 뜬 하루만 검사됐음 → `splitExamples`가 두 섹션의 행을 데이터로 비교(같은 자리의 템플릿 행과 동일하면 제외). 남는 행이 없으면 섹션째 제외하고 발행 창에 이름을 알림.
- 편집기에서 손대지 않은 준비물 행은 회색. 예시만 빠지고 다른 경고가 없어도 발행 창에 안내가 뜸.
- 행 비교는 키 순서를 무시하고(저장본은 `jsonb`라 순서가 바뀜) 위치도 보지 않음(한 줄을 지워도 나머지를 알아봄).
- 남은 것(확인함): 편집 표시로 검사하는 기존 목록(일정표 등)은 위치로 비교하므로, 예시 행 하나를 지우면 뒤의 예시 행이 그대로 발행됨. 승인받지 않아 고치지 않음.

## 2026-12-29 (69) — 목록의 행을 지워도 남은 예시가 발행에서 빠지게 (사용자 승인)

- 원인: 예시 판정이 '몇 번째 줄'로만 비교 → 한 줄 지우면 아래 행이 모두 내 글로 취급돼 발행·편집기 표시 모두 틀림.
- `isExampleText` 하나를 발행(`splitExamples`)과 편집기 회색 표시(`Editable`)가 함께 씀: 손대지 않은 행은 위치와 상관없이, 8자 이상 문장은 다른 행의 것과 같아도 예시. 짧은 값("18:00")은 반복되므로 제자리에서만.
- 함께 고침: (68)에서 일정 섹션의 '일부만 고친 행'에 남은 예시가 발행 창 경고에서 빠졌음.

## 2026-12-29 (70) — 행이 다 빠진 섹션은 섹션째 제외 (사용자 승인)

- 일정표·메뉴·안내 등 '목록이 곧 내용'인 섹션(`ROWS`)은 남는 행이 없으면 제외하고 발행 창에 이름을 알림. 참석 인원(party)·상품(prize)이 있으면 유지, 사용자가 직접 비운 목록은 유지.
- 함께 고친 기존 오류: (1) 카운트다운 단위 이름("Days" 등)이 예시 행으로 취급돼, 손대지 않으면 실시간 카운트다운이 통째로 빠진 채 발행됐음. (2) 패널에서만 고치는 칸(챔피언 아이콘 등)을 바꿔도 행이 빠졌음 → 행 전체가 예시 그대로일 때만 제외.

## 2026-12-29 (71) — 발행 창 문구 바로잡기 (사용자 승인)

- "언제든 대시보드에서 변경 가능해요"는 사실이 아니었음(대시보드에는 공개 상태 변경이 없음) → "편집기에서 다시 발행하면 바꿀 수 있어요".

## 2026-12-29 (72) — 초대장 비밀번호 잠금 (사용자 승인)

- `invitations.lock_hash`(scrypt, `data`와 분리)·`lock_tries`·`lock_window` + `take_unlock_try` 함수: `supabase/migrations/0012_invitation_lock.sql`. **SQL을 먼저 적용한 뒤 배포**(칸이 없으면 공개 페이지가 오류).
- 서버가 확인하기 전에는 내용을 보내지 않음: `/i/` 본문·메타·OG 카드, 방명록·참석 명단·인원, 참석 응답, 하객 사진(`lock.ts`의 `mayEnter`). 잠긴 링크 미리보기는 제작자가 직접 적은 공유 제목·설명·사진만.
- 10분에 30번 틀리면 잠시 잠김(맞으면 횟수 반납). 비밀번호를 바꾸면 이전 쿠키 무효.
- 로컬에서 임시 대체 DB로 빌드해 18개 흐름 확인. 같은 날 SQL을 실서비스 DB에 적용하고 b7cbb40 배포. 실사이트에서 시험 초대장(확인 후 삭제)으로 잠금 화면·내용 비노출·링크 미리보기, 실제 Postgres의 횟수 제한 확인. 남은 확인: 실제 계정으로 비밀번호를 정해 발행하고 입력해 열기.
