# Component Registry

Stack: Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4. Design system driven by
`src/app/tokens.css` (CSS variables + base classes). Primitives are thin React wrappers over those
classes so fidelity stays with the approved tokens; reuse these before creating new ones.

| Design component | Design source | Code component | Variants/states | Responsive / A11y | Status |
|---|---|---|---|---|---|
| Button | tokens.css `.btn` | `src/components/ui/button.tsx` | primary / wax / ghost / outline · sizes sm·md·lg · `:active` scale, `:hover` | `type="button"` default; native focus | done |
| Logo (lockup) | moi-symbols `#chodaekung-lockup` | `src/components/ui/logo.tsx` | ck-logo (sm/lg/xl via class) | `role="img"` + aria-label | done |
| Seal (wax) | tokens.css `.seal` | `src/components/ui/seal.tsx` | size/font via `style` | decorative | done |
| Icon (sprite) | moi-symbols.svg | `src/components/ui/icon.tsx` | any `#id` via `name` | `aria-hidden` | done |
| Inline 쿵 seal | tokens.css `.seal-kung` | (plain `<span class="seal-kung">`) | rest/hover press | decorative | reused as-is |

## Feature components

| Design source | Code component | Notes | Status |
|---|---|---|---|
| 03 gallery — search/sort + grid | `src/components/templates/template-gallery.tsx` | client; owns query, sort, favorites; renders category nav (empty ones dimmed), search row, category sections, empty-result status; `children` (custom event banner) hides while a query has results | done |
| 03 gallery — template card | `src/components/templates/template-card.tsx` | client; favorite toggle (heart fill/outline), optional img filter, badge free/pro/new | done |
| 03 gallery — category quick-nav | `src/components/templates/category-nav.tsx` | client; scroll-spy active state + smooth scroll (-80 offset) | done |
| Per-field text style (derived; not in mockups) | `src/components/editor/text-style-controls.tsx` (+ `src/lib/invitation/text-style.ts`) | client; size/color/font/bold/italic per Editable field → `section.style.text[path]`. Rendered by `<Editable>` via `TextStyleContext` (editor + public). Two surfaces sharing one selection: inspector "문구 스타일" panel + preview floating toolbar (`.ts-float`). | done |
| Admin console (derived; not in mockups) | `src/components/admin/admin-client.tsx` (+ `src/app/admin/`, `src/lib/db/admin.ts`, `src/lib/invitation/admin-store.ts` + `admin-actions.ts`) | client tabs 초대장/유저, search, 4 stat cards, row actions w/ window.confirm + `router.refresh()`. Server-gated by `public.admins` (email allowlist, migration 0006). Reuses dashboard/media layout tokens. | done (needs migration 0006 + logged-in check) |
| 03 gallery — custom event | `src/components/templates/custom-event.tsx` (choices in `src/lib/custom-event.ts`, shared with /new) | client; banner + modal, name/mood/section inputs, live AI preview, create → `/new?event=&mood=&sections=` → blank invitation with those sections | done |
| (파생) 선택형 모듈: 메뉴·비용·안내·갤러리 | `src/components/viewer/sections/modules.tsx` | 전용 렌더러가 없는 테마용. 참석자·계좌 섹션의 `.acc-*` 모양 재사용, 다크 테마 포함. 테마 전용 것이 있으면 그것이 우선 | done |
| 05 wizard | `src/components/new/new-invitation-wizard.tsx` | client; 4-step stepper, 34-event grid, custom panel (icon/mood/preview), controlled basic-info form, template picker, dynamic summary, `?event=` prefill via `window.location` | done |
| 06 desktop editor | `src/components/editor/editor-client.tsx` | client; **loads any invitation via `/editor?slug=` (all 8 themes; falls back to romantic)**, per-slug localStorage autosave/restore; 3-col shell, section list (select/hide/duplicate/delete/add/drag-reorder), **live preview via `<InvitationViewer contained>`**, Content(cover/message/location/**date/schedule(+add·remove items)/gallery/rsvp(options)/ending**) + Style(theme preset re-theme, accent via `--wax`, cover bg) live; Layout/Animation stubbed | done |
| Content editors (shared) | `src/components/editor/content-editors.tsx` | client; `<ContentEditors draft patch selectedId>` — **one** set of per-section editors used by BOTH desktop inspector and mobile sheet (no duplication/drift). Covers **every** section type (matchInfo·champions added 2026-09-11). `find` prefers the selected instance so duplicated sections are editable. Emits `.insp-*` (styled under `.editor-page` for both). | done |
| Image cropper (shell; §5, no mockup) | `src/components/editor/image-cropper.tsx` (+ `.ic-*` in editor.css, `COVER_CROP_ASPECT`) | client, no dep; pan/zoom crop over a fixed-aspect frame (rule-of-thirds grid) → JPEG File via canvas. Opened by `<PhotoUpload cropAspect>` on cover uploads (3:4); gallery/location upload direct. §15 fallback (neutral/tokenized). | done |
| 07 mobile editor | `src/components/editor/mobile-editor.tsx` (+ `editor-shared.ts`, `.ed-mobile` CSS) | client; bottom-sheet model (§7.4): top bar, live preview, 4 bottom tabs (내용/디자인/섹션/효과) → bottom sheet panels. **Shares one state with desktop** — `EditorClient` owns state, passes `EditorApi` to `<MobileEditor>`; both layouts toggle by breakpoint (≤960px). Content sheet renders **`<ContentEditors>` (full parity with desktop)** + dynamic section chips; design(theme/accent/cover) + sections + mode all drive the same live preview | done |
| 08 publish/share | `src/components/editor/publish-dialog.tsx` | client dialog opened from editor; visibility radios, OG/Kakao/QR preview tabs (data-driven from invitation), copy-link + native-share wired (Kakao/QR stubbed); styles in `editor.css` under `.pub-overlay` | done ; lists untouched example text/photos before publishing (`lib/invitation/examples.ts`) |
| 04 dashboard | `src/components/dashboard/dashboard-client.tsx` | client; sidebar nav, 4 stat cards, status tabs + title-search filter, invitation card grid (preview → `/i/[slug]`, edit → `/editor?slug=[slug]`) | done |
| 09 rsvp dashboard | `src/components/rsvp/rsvp-client.tsx` | client; stats+bars, line/donut charts (inline SVG), response table with chip filter + name search + CSV export (Blob download) | done |

## Backend / data layer (Supabase — anonymous/link MVP)

Server-only, service-role access; app falls back to bundled samples when unconfigured.

| Piece | Code | Notes |
|---|---|---|
| Schema | `supabase/migrations/0001_init.sql` | `invitations` (slug PK, data jsonb, visibility, secret `edit_token`) + `rsvps`; RLS on with public-read-live + anon-rsvp-insert policies; writes are server-only |
| Server client | `src/lib/db/client.ts` | `isDbEnabled()` / `getServiceClient()` (service role, bypasses RLS). Never import client-side |
| Data store | `src/lib/invitation/store.ts` | `getPublishedInvitation` (live DB row or `null`→404; curated samples only in no-DB demo), `upsertInvitation` (edit_token owner check), `submitRsvp`, `listRsvps` |
| Env | `.env.example` | `NEXT_PUBLIC_SUPABASE_URL` / `_ANON_KEY` + server-only `SUPABASE_SERVICE_ROLE_KEY` |

Viewer route `/i/[slug]` now `await getPublishedInvitation(slug)` (dynamic, server-rendered); an unknown/deleted/draft slug calls `notFound()` → branded `src/app/not-found.tsx`.

## Invitation viewer + section renderer (CLAUDE.md §7.3)

Structured-data model in `src/lib/invitation/types.ts` (`Invitation` = `sections[]` + `theme`;
rich text as `Line`/`Run`, never HTML). `section.type` → one renderer via
`src/components/viewer/section-registry.ts`. `<InvitationViewer>` renders the themed root
(`iv t-<theme>`) + share pill; real published route is `/i/[slug]`.

| Piece | Code | Notes |
|---|---|---|
| Model + types | `src/lib/invitation/types.ts` | Invitation/Section union/Theme/Line |
| Falling effect layer | `src/components/viewer/bg-effect.tsx` + viewer.css `.iv-fx` | `invitation.effect`: 벚꽃·눈·낙엽·개나리·안개꽃. 장식(aria-hidden, 탭 통과), 동작 최소화면 끔. 편집 프리뷰는 폰 화면 안에서만 |
| Opening overlay | `src/components/viewer/envelope-opening.tsx` + viewer.css `.iv-open` | `invitation.opening`: 봉투 열기 · 커튼 열기. CSS 애니메이션, 눌러서 건너뜀, 동작 최소화면 숨김. 효과는 `effectScope: "cover"`로 표지에만 둘 수 있음 |
| Frame cover (액자) | viewer.css `.gcover-frame` (GenericCover) | 사진을 여백 안에 두고 아래에 먹색 글씨. 모던 청첩장 `sample-wedding-modern.ts`가 사용 |
| Family section (혼주) | `sections/family.tsx`, viewer.css `.iv-family` | 전 테마. 부모님 성함이 있는 줄만 손님에게 표시. 편집 패널 묶음은 `data-type`으로 찾음 |
| Video section | `src/components/viewer/sections/video.tsx` + `lib/invitation/video.ts` | 유튜브(nocookie) 삽입, 가로/쇼츠. 주소가 없으면 공개 화면에서 안 보임 |
| Interview / Profile sections | `src/components/viewer/sections/interview.tsx`, `profile.tsx` | `.acc-card` 모양 재사용. 소개는 사진(1:1)·함께한 지 N일 선택 |
| Theme registry | `src/components/viewer/section-registry.ts` | **theme → (type → renderer)**; per-theme renderer sets |
| Romantic renderers | `src/components/viewer/sections/*.tsx` | cover, message, date(+calendar/countdown), location, gallery, schedule, rsvp (client), ending |
| Minimal renderers | `src/components/viewer/sections/minimal/*.tsx` | own 8 renderers + numbered `MinimalHead` (structural, not a recolor) |
| Cute renderers | `src/components/viewer/sections/cute/*.tsx` | warm pastel MOMO-mascot theme; adds type **notice**; reuses cover(mascot)/date(pill)/location(photo+address)/gallery/rsvp/ending; `CCard` shell w/ colored eyebrow pill (rose/sage/lav/butter) |
| Editorial renderers | `src/components/viewer/sections/editorial/*.tsx` | magazine/film theme; adds type **quote**; reuses cover(coverSub)/message(num+dropCap+twoCol → article)/details(num)/location(num+photoCap)/gallery(num+mag grid)/rsvp(num+innerTitle)/ending(colophon); `ESection` shell (num + label + serif headline) |
| Developer renderers | `src/components/viewer/sections/developer/*.tsx` | terminal/monospace theme; no new types — reuses cover(from+json)/date(bigDate+subLabel+dataGrid)/location(rows)/schedule/gallery/rsvp(progress)/ending; `DSection` shell ("# name" + badge, badges derived/constant); titlebar+ASCII banner+scanlines are chrome |
| Battle renderers | `src/components/viewer/sections/battle/*.tsx` | dark theme; adds section types **versus, matchInfo, countdown, rules, roster, accept** + battle cover/location/ending |
| Timeline renderers | `src/components/viewer/sections/timeline/*.tsx` | pastel schedule theme; adds types **details, timeline, menu, checklist, cost, route, dayPlan** (+ cover/location/cta(accept)/ending); checklist + MT day-tab interactivity |
| Gaming renderers | `src/components/viewer/sections/gaming/*.tsx` | dark + neon-pastel LoL-party theme; adds types **gInfo, lanes, tierChart, champions** + reuses cover(imgFilter tint)/countdown/rules/accept(client CTA)/ending; `GSection` shell |
| Rich text | `src/components/viewer/rich-text.tsx` | renders `Line[]`; `em` → weight+accent |
| Viewer shell | `src/components/viewer/invitation-viewer.tsx` | picks `themeRegistry[theme]`, passes `index`; themed root + fixed share pill |
| Theme: romantic | `viewer.css` `.iv.t-romantic` | serif, rose, calendar+countdown |
| Theme: minimal | `viewer.css` `.iv.t-minimal` | swiss editorial grid, B/W contrast, data grid + block rsvp |
| Theme: cute | `viewer.css` `.iv.t-cute` | warm pastel gradient, rounded cards, MOMO mascot (bounce), colored eyebrow pills, date pill+countdown, notice list, 3-col gallery, tinted RSVP; sample cozy-home (housewarming) |
| Theme: editorial | `viewer.css` `.iv.t-editorial` | magazine/film; grain+gradient cover, issue no., serif italics, big section numbers, drop cap, k/v details table, full-bleed photo caption, magazine grid gallery, pull quote, dark RSVP+ending; sample after-hours |
| Theme: developer | `viewer.css` `.iv.t-developer` | dark terminal, monospace, ANSI colors, CRT scanlines; titlebar, ASCII banner, syntax-highlighted JSON, ASCII date, ANSI tables, hue-filtered gallery, `[✓]` RSVP + progress bar, `$`-command buttons; sample dev-meetup |
| Theme: battle | `viewer.css` `.iv.t-battle` | dark; VS matchup, match info grid, countdown, rules+prize, roster, accept/decline CTA, stamp ending |
| Theme: timeline | `viewer.css` `.iv.t-timeline` | pastel; timeline (done/now), menu cards, checklist, cost split, MT route + day tabs; 3 scenario samples 집들이/번개/MT |
| Theme: gaming | `viewer.css` `.iv.t-gaming` | dark #14101E + neon pastel; hero cover w/ hue-filter tint, lane roster (open slots + tier badges), tier chart, champion pool, gradient CTA; 3 samples 빠대/내전/랭크 (lol-quick/scrim/rank) |

**Finding:** all 8 viewer themes are now implemented (romantic, minimal, cute, editorial,
developer, battle, timeline, gaming). They are structurally different (different cover, section
headers, date presentation, rsvp, ending), not token recolors — so each theme ships its own set.
A theme renders a **subset** of section types (`ThemeSet` is `Partial`; the viewer skips types a
theme doesn't provide). Battle added 6 new types (versus/matchInfo/countdown/rules/roster/accept);
timeline added 7 (details/timeline/menu/checklist/cost/route/dayPlan); gaming added 4
(gInfo/lanes/tierChart/champions) and reuses cover/countdown/rules/accept/ending by extending their
content (e.g. cover `imgFilter`, countdown/rules optional section headers); cute added 1 (notice);
editorial added 1 (quote). Editorial and developer show the superset pattern at its clearest —
developer added **zero** new types: it re-renders the standard cover/date/location/schedule/gallery/
rsvp/ending as a terminal session, reading a few extra optional fields (cover from/json, date
subLabel, location rows, rsvp progress). Same data, radically different view (§7.1).
Content stays a semantic superset (`types.ts`) so the same data can feed any theme (§7.1).

Sample data: `src/lib/invitation/sample-romantic.ts` + `samples.ts` (placeholder store until a
data layer exists). Modes: Scroll implemented; Story/Magazine pending (PRD §10).

## Page-CSS scoping convention
Each screen's ported CSS is wrapped under a unique root class via CSS nesting
(`.landing { … }`, `.gallery { … }`) so global class names (`.nav`, `.head`, …) never
collide across routes (Next App Router keeps visited routes' CSS in the document).
The page's root element carries that class. Shared bits stay in tokens.css / primitives.

## Reused base classes (from tokens.css, not yet wrapped)
`.chip`, `.card`, `.input`, `.input-label`, `.divider`, type classes (`.t-h1`…`.eyebrow`) — wrap into
React primitives when the first screen that needs them is built.

## Pending primitives (create when first needed)
Input/Textarea, Select, Checkbox/Radio/Switch, Tabs/SegmentedControl, Dialog, BottomSheet, Toast,
Card, TemplateCard, ShareDialog, RSVPForm, section renderer registry (viewers).

## Invitation lock (2026-12-29)
| Component | Code | Notes |
|---|---|---|
| Locked invitation screen | `src/components/ui/notice-screen.tsx` + `src/components/viewer/lock-form.tsx` | NoticeScreen now takes `children` and an optional `cta`; password field 16px (no iOS zoom), error in `role="alert"` |
