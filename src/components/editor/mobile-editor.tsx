"use client";

import { useRef, useState } from "react";
import type { CSSProperties, Dispatch, PointerEvent as ReactPointerEvent, SetStateAction } from "react";
import { Icon } from "@/components/ui/icon";
import { InvitationViewer } from "@/components/viewer/invitation-viewer";
import { ClosingField, ContentEditors, PhotoUpload } from "./content-editors";
import { TextStyleControls } from "./text-style-controls";
import { TypeMenu } from "./type-menu";
import { ACCENTS, BG_EFFECTS, BG_PATTERNS, COVER_TONES, bgColorsFor, paletteInk, COVER_CROP_ASPECT, COVER_LAYOUTS, FONTS, PALETTES, TEXT_COLORS, coverImagePatch, coverPhotosFor, syncCoverDate, EVENT_TEMPLATES, OPENINGS, REVEALS, THEME_PRESETS, metaFor, type Mode } from "./editor-shared";
import { themeRegistry } from "@/components/viewer/section-registry";
import { syncEventDate } from "@/lib/invitation/event-date";
import type { Invitation, Section, SectionType, TextStyle } from "@/lib/invitation/types";

/** Shared editor state/actions, owned by EditorClient and consumed by both layouts. */
export type EditorApi = {
  draft: Invitation;
  visibleDraft: Invitation;
  setDraft: Dispatch<SetStateAction<Invitation>>;
  title: string;
  selectedId: string;
  setSelectedId: (id: string) => void;
  mode: Mode;
  setMode: (m: Mode) => void;
  accent: string | null;
  setAccent: (c: string | null) => void;
  font: string;
  setFont: (id: string) => void;
  textColor: string | null;
  setTextColor: (c: string | null) => void;
  fontScale: number;
  setFontScale: (n: number) => void;
  letterSpacing: number;
  setLetterSpacing: (n: number) => void;
  lineHeight: number;
  setLineHeight: (n: number) => void;
  bgColor: string | null;
  setBgColor: (c: string | null) => void;
  resetDesign: () => void;
  handleInlineEdit: (secId: string, path: string, value: string, asLines: boolean) => void;
  setSecStyle: (key: "accent" | "bg", val: string | null) => void;
  // Per-field text styling (tap a preview text field → style it). Shared with desktop.
  selectedField: { secId: string; path: string } | null;
  setSelectedField: (f: { secId: string; path: string } | null) => void;
  selFieldStyle?: TextStyle;
  patchTextStyle: (secId: string, path: string, partial: Partial<TextStyle> | null) => void;
  previewStyle?: CSSProperties;
  patch: (id: string, content: object) => void;
  addSection: (type: SectionType) => void;
  changeSectionType: (id: string, type: SectionType) => void;
  del: (id: string) => void;
  duplicate: (id: string) => void;
  toggleHide: (id: string) => void;
  hidden: Set<string>;
  applyTemplate: (sampleSlug: string) => void;
  reorder: (to: number) => void;
  move: (from: number, to: number) => void;
  dragIndex: { current: number | null };
  cover?: Extract<Section, { type: "cover" }>;
  templateDefaults?: Invitation | null;
  openPublish: () => void;
  openPreview: () => void;
};

type MTab = "content" | "design" | "sections" | "anim";
const TABS: { id: MTab; label: string }[] = [
  { id: "content", label: "내용" },
  { id: "design", label: "디자인" },
  { id: "sections", label: "섹션" },
  { id: "anim", label: "효과" },
];
const SHEET_SUB: Record<MTab, string> = {
  content: "Cover · Message · Location",
  design: "Theme · Color · Cover",
  sections: "Add · Reorder",
  anim: "Mode · Animation · Timing",
};

export function MobileEditor({ api }: { api: EditorApi }) {
  const [sheet, setSheet] = useState<MTab | null>(null);
  const { draft, visibleDraft, previewStyle, title } = api;

  return (
    <div className="ed-mobile">
      <div className="m-top">
        <button className="m-btn" type="button" aria-label="뒤로">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M15 18 9 12l6-6" />
          </svg>
        </button>
        <div className="m-title">
          <div className="n">{title}</div>
          <div className="s">
            <span className="d" /> Saved
          </div>
        </div>
        <button className="m-btn" type="button" aria-label="미리보기" onClick={api.openPreview}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </button>
        <button className="m-btn primary m-pub" type="button" aria-label="발행" onClick={api.openPublish}>발행</button>
      </div>

      <div className="m-preview" style={previewStyle}>
        <InvitationViewer invitation={visibleDraft} contained onEdit={api.handleInlineEdit} onSelectSection={api.setSelectedId} onSelectField={(secId, path) => api.setSelectedField({ secId, path })} selectedId={api.selectedId} templateDefaults={api.templateDefaults} />
      </div>

      {/* Tap a preview text field → style it (size/color/font/weight/italic), pinned above the tabs.
          Hidden while a bottom sheet is open (the sheet covers the preview). */}
      {!sheet && api.selectedField && (
        <div className="m-ts-float">
          <div className="m-ts-float-head">
            <span>문구 스타일</span>
            <button type="button" aria-label="닫기" onClick={() => api.setSelectedField(null)}>×</button>
          </div>
          <TextStyleControls
            value={api.selFieldStyle}
            onChange={(p) => api.selectedField && api.patchTextStyle(api.selectedField.secId, api.selectedField.path, p)}
            onReset={() => api.selectedField && api.patchTextStyle(api.selectedField.secId, api.selectedField.path, null)}
          />
        </div>
      )}

      <div className="m-tabs">
        {TABS.map((t) => (
          <button key={t.id} type="button" className={`m-tab${sheet === t.id ? " active" : ""}`} onClick={() => setSheet(t.id)}>
            <TabIcon tab={t.id} />
            <span className="lbl">{t.label}</span>
          </button>
        ))}
      </div>

      <div className={`m-backdrop${sheet ? " open" : ""}`} onClick={() => setSheet(null)} />
      <div className={`m-sheet${sheet ? " open" : ""}`} role="dialog" aria-hidden={!sheet} inert={!sheet}>
        <div className="m-handle" />
        <div className="m-sheet-head">
          <div className="m-sheet-title">
            {sheet ? TABS.find((t) => t.id === sheet)!.label : ""}
            {sheet && <span className="sub">{SHEET_SUB[sheet]}</span>}
          </div>
          <button className="m-sheet-close" type="button" onClick={() => setSheet(null)} aria-label="닫기">
            ×
          </button>
        </div>
        <div className="m-sheet-body">
          {sheet === "content" && <ContentPanel api={api} />}
          {sheet === "design" && <DesignPanel api={api} />}
          {sheet === "sections" && <SectionsPanel api={api} />}
          {sheet === "anim" && <AnimPanel api={api} />}
        </div>
      </div>

      {/* draft is referenced so theme/section changes re-render the sheet panels */}
      <span hidden data-theme={draft.theme} />
    </div>
  );
}

function ContentPanel({ api }: { api: EditorApi }) {
  // Quick-jump chips reflect the invitation's actual sections (deduped by type).
  const chips = [...new Set(api.draft.sections.map((s) => metaFor(s.type).label))];
  return (
    <>
      <DecorTabs tabs={chips} />
      <ContentEditors draft={api.draft} patch={api.patch} selectedId={api.selectedId} />
      <div className="insp-group">
        <h5>캘린더</h5>
        <div className="insp-field">
          <div className="insp-label">행사 일시</div>
          <input
            className="insp-input"
            type="datetime-local"
            aria-label="행사 일시"
            value={api.draft.eventStart ?? ""}
            onChange={(e) => { const iso = e.target.value || undefined; api.setDraft((d) => syncCoverDate(syncEventDate(d, iso), iso)); }}
          />
          <div style={{ fontSize: 11, color: "var(--fg-3, #8a8a99)", marginTop: 6, lineHeight: 1.5 }}>
            카운트다운·“캘린더에 추가”의 기준이에요. 배틀·게이밍 테마는 커버 날짜도 이 일시를 따라가요.
          </div>
        </div>
        <ClosingField value={api.draft.closeAfterDays} onChange={(closeAfterDays) => api.setDraft((d) => ({ ...d, closeAfterDays }))} />
      </div>
      <div className="insp-group">
        <h5>참여 인원</h5>
        <div className="insp-field">
          <div className="insp-label">정원 (참석 인원 제한)</div>
          <input
            className="insp-input"
            type="number"
            aria-label="정원 (참석 인원 제한)"
            min={0}
            placeholder="비우면 제한 없음 · 예: 20"
            value={api.draft.capacity ?? ""}
            onChange={(e) => { const n = parseInt(e.target.value, 10); api.setDraft((d) => ({ ...d, capacity: Number.isFinite(n) && n > 0 ? n : undefined })); }}
          />
          <div style={{ fontSize: 11, color: "var(--fg-3, #8a8a99)", marginTop: 6, lineHeight: 1.5 }}>
            참석 인원(동반 포함)이 이 수에 도달하면 초대장에 ‘마감’이 표시되고 새 참석 응답이 막혀요.
          </div>
        </div>
      </div>
    </>
  );
}

function DesignPanel({ api }: { api: EditorApi }) {
  const { draft, setDraft, accent, setAccent, font, setFont, textColor, setTextColor, fontScale, setFontScale, letterSpacing, setLetterSpacing, lineHeight, setLineHeight, bgColor, setBgColor, resetDesign, selectedId, setSecStyle, cover, patch, applyTemplate } = api;
  const selSec = draft.sections.find((s) => s.id === selectedId);
  const hasCustomDesign =
    !!(draft.accent || draft.font || draft.textColor || draft.fontScale || draft.letterSpacing || draft.lineHeight || draft.bgColor) ||
    draft.sections.some((s) => s.style);
  const applyPalette = (p: (typeof PALETTES)[number]) =>
    setDraft((d) => ({ ...d, accent: p.accent ?? undefined, bgColor: p.bg ?? undefined, textColor: p.text ?? undefined }));
  const paletteActive = (p: (typeof PALETTES)[number]) => (p.accent ?? null) === accent && (p.bg ?? null) === bgColor && (p.text ?? null) === textColor;
  return (
    <>
      <DecorTabs tabs={["이벤트", "테마", "색상", "커버"]} />
      <div className="m-group">
        <h6>이벤트 종류</h6>
        <div className="m-radios">
          {EVENT_TEMPLATES.map((e) => (
            <button key={e.slug} type="button" className="m-radio" onClick={() => applyTemplate(e.slug)}>
              {e.label}
            </button>
          ))}
        </div>
        <p className="m-note" style={{ marginTop: 8 }}>선택한 이벤트 템플릿(테마·섹션)으로 교체돼요.</p>
      </div>
      <div className="m-group">
        <h6>테마</h6>
        <div className="m-radios">
          {THEME_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`m-radio${draft.theme === p.id ? " active" : ""}`}
              disabled={!p.enabled}
              onClick={() => p.enabled && setDraft((d) => ({ ...d, theme: p.id }))}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <div className="m-group">
        <h6>색상 팔레트</h6>
        <div className="palette-row">
          {PALETTES.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`palette-chip${paletteActive(p) ? " active" : ""}`}
              style={{ background: p.bg ?? "var(--card)", color: paletteInk(p) }}
              onClick={() => applyPalette(p)}
              title={p.label}
            >
              <span className="palette-dot" style={{ background: p.accent ?? "var(--muted)" }} />
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <div className="m-group">
        <h6>강조색</h6>
        <div className="m-colors">
          <button type="button" className={`m-color m-color-none${accent === null ? " active" : ""}`} aria-label="테마 기본색" onClick={() => setAccent(null)} />
          {ACCENTS.map((c) => (
            <button key={c} type="button" className={`m-color${accent === c ? " active" : ""}`} style={{ background: c }} aria-label={c} onClick={() => setAccent(c)} />
          ))}
          <label className="m-color m-color-custom" style={accent && !ACCENTS.includes(accent) ? { background: accent } : undefined}>
            <input type="color" value={accent ?? "#E38B8B"} onChange={(e) => setAccent(e.target.value)} aria-label="직접 색상 선택" />
          </label>
        </div>
      </div>
      <div className="m-group">
        <h6>글씨체</h6>
        <div className="m-radios">
          {FONTS.map((f) => (
            <button key={f.id} type="button" className={`m-radio${font === f.id ? " active" : ""}`} style={{ fontFamily: f.stack }} onClick={() => setFont(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <div className="m-group">
        <h6>글씨 크기</h6>
        <div className="m-radios">
          {([["아주 작게", 0.85], ["작게", 0.92], ["기본", 1], ["크게", 1.12], ["아주 크게", 1.25]] as const).map(([label, n]) => (
            <button key={label} type="button" className={`m-radio${fontScale === n ? " active" : ""}`} onClick={() => setFontScale(n)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="m-group">
        <h6>자간</h6>
        <div className="m-radios">
          {([["좁게", -0.02], ["기본", 0], ["넓게", 0.04]] as const).map(([label, n]) => (
            <button key={label} type="button" className={`m-radio${letterSpacing === n ? " active" : ""}`} onClick={() => setLetterSpacing(n)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="m-group">
        <h6>줄 간격</h6>
        <div className="m-radios">
          {([["좁게", 0.92], ["기본", 1], ["넓게", 1.12]] as const).map(([label, n]) => (
            <button key={label} type="button" className={`m-radio${lineHeight === n ? " active" : ""}`} onClick={() => setLineHeight(n)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="m-group">
        <h6>글씨색</h6>
        <div className="m-colors">
          <button type="button" className={`m-color m-color-none${textColor === null ? " active" : ""}`} aria-label="테마 기본색" onClick={() => setTextColor(null)} />
          {TEXT_COLORS.map((c) => (
            <button key={c} type="button" className={`m-color${textColor === c ? " active" : ""}`} style={{ background: c }} aria-label={c} onClick={() => setTextColor(c)} />
          ))}
          <label className="m-color m-color-custom" style={textColor && !TEXT_COLORS.includes(textColor) ? { background: textColor } : undefined}>
            <input type="color" value={textColor ?? "#2A2A3E"} onChange={(e) => setTextColor(e.target.value)} aria-label="직접 글씨색 선택" />
          </label>
        </div>
      </div>
      <div className="m-group">
        <h6>배경 무늬</h6>
        <div className="m-radios">
          {BG_PATTERNS.map((p) => (
            <button key={p.id} type="button" className={`m-radio${(draft.pattern ?? "none") === p.id ? " active" : ""}`} onClick={() => setDraft((d) => ({ ...d, pattern: p.id === "none" ? undefined : p.id }))}>
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <div className="m-group">
        <h6>배경색</h6>
        <div className="m-colors">
          <button type="button" className={`m-color m-color-none${bgColor === null ? " active" : ""}`} aria-label="테마 기본색" onClick={() => setBgColor(null)} />
          {bgColorsFor(draft.theme).map((c) => (
            <button key={c} type="button" className={`m-color${bgColor === c ? " active" : ""}`} style={{ background: c, borderColor: "var(--line)" }} aria-label={c} onClick={() => setBgColor(c)} />
          ))}
          <label className="m-color m-color-custom" style={bgColor && !bgColorsFor(draft.theme).includes(bgColor) ? { background: bgColor } : undefined}>
            <input type="color" value={bgColor ?? "#FFFFFF"} onChange={(e) => setBgColor(e.target.value)} aria-label="직접 배경색 선택" />
          </label>
        </div>
      </div>
      {selSec && (
        <div className="m-group">
          <h6>선택한 섹션 · {metaFor(selSec.type).label}</h6>
          <div className="m-lbl" style={{ marginBottom: 6 }}>강조색</div>
          <div className="m-colors">
            <button type="button" className={`m-color m-color-none${!selSec.style?.accent ? " active" : ""}`} aria-label="기본" onClick={() => setSecStyle("accent", null)} />
            {ACCENTS.map((c) => (
              <button key={c} type="button" className={`m-color${selSec.style?.accent === c ? " active" : ""}`} style={{ background: c }} aria-label={c} onClick={() => setSecStyle("accent", c)} />
            ))}
            <label className="m-color m-color-custom" style={selSec.style?.accent && !ACCENTS.includes(selSec.style.accent) ? { background: selSec.style.accent } : undefined}>
              <input type="color" value={selSec.style?.accent ?? "#E38B8B"} onChange={(e) => setSecStyle("accent", e.target.value)} aria-label="직접 강조색 선택" />
            </label>
          </div>
          <div className="m-lbl" style={{ margin: "12px 0 6px" }}>배경색</div>
          <div className="m-colors">
            <button type="button" className={`m-color m-color-none${!selSec.style?.bg ? " active" : ""}`} aria-label="기본" onClick={() => setSecStyle("bg", null)} />
            {bgColorsFor(draft.theme).map((c) => (
              <button key={c} type="button" className={`m-color${selSec.style?.bg === c ? " active" : ""}`} style={{ background: c, borderColor: "var(--line)" }} aria-label={c} onClick={() => setSecStyle("bg", c)} />
            ))}
            <label className="m-color m-color-custom" style={selSec.style?.bg && !bgColorsFor(draft.theme).includes(selSec.style.bg) ? { background: selSec.style.bg } : undefined}>
              <input type="color" value={selSec.style?.bg ?? "#FFFFFF"} onChange={(e) => setSecStyle("bg", e.target.value)} aria-label="직접 배경색 선택" />
            </label>
          </div>
          <p className="m-note" style={{ marginTop: 8 }}>프리뷰에서 섹션 글씨를 탭해 고른 뒤, 그 섹션만 색을 바꿔요.</p>
        </div>
      )}
      {cover && (
        <div className="m-group">
          <h6>커버 레이아웃</h6>
          <div className="m-radios">
            {COVER_LAYOUTS.map((l) => (
              <button
                key={l.id}
                type="button"
                className={`m-radio${(cover.content.layout ?? "theme") === l.id ? " active" : ""}`}
                onClick={() => patch(cover.id, { layout: l.id })}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="m-group">
        <h6>커버 배경</h6>
        <div className="m-thumbs">
          {cover && /^https?:\/\//.test(cover.content.image) && (
            <button type="button" className="m-thumb active" style={{ backgroundImage: `url('${cover.content.image}')` }} aria-label="업로드한 커버" />
          )}
          {coverPhotosFor(draft.theme).map((p) => (
            <button
              key={p}
              type="button"
              className={`m-thumb${cover?.content.image === p ? " active" : ""}`}
              style={{ backgroundImage: `url(/assets/photos/${p}.jpg)` }}
              aria-label={p}
              onClick={() => cover && patch(cover.id, coverImagePatch(draft.theme, cover.content.layout, p))}
            />
          ))}
        </div>
        <div style={{ marginTop: 10 }}>
          <PhotoUpload onUploaded={(url) => cover && patch(cover.id, coverImagePatch(draft.theme, cover.content.layout, url))} label="+ 커버 사진 업로드" cropAspect={COVER_CROP_ASPECT} />
        </div>
        <div className="m-lbl" style={{ margin: "12px 0 6px" }}>사진 색감</div>
        <div className="m-radios">
          {COVER_TONES.map((t) => (
            <button key={t.id} type="button" className={`m-radio${(cover?.content.tone ?? "none") === t.id ? " active" : ""}`} onClick={() => cover && patch(cover.id, { tone: t.id === "none" ? undefined : t.id })}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="m-group">
        <h6>콘텐츠 폭</h6>
        <div className="m-radios">
          {([["narrow", "좁게"], ["normal", "기본"], ["wide", "넓게"]] as const).map(([id, label]) => (
            <button key={id} type="button" className={`m-radio${(draft.layout?.width ?? "normal") === id ? " active" : ""}`} onClick={() => setDraft((d) => ({ ...d, layout: { ...d.layout, width: id } }))}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="m-group">
        <h6>배경</h6>
        <div className="m-radios">
          {([["soft", "부드럽게"], ["solid", "단색"], ["none", "꽉 채움"]] as const).map(([id, label]) => (
            <button key={id} type="button" className={`m-radio${(draft.layout?.background ?? "soft") === id ? " active" : ""}`} onClick={() => setDraft((d) => ({ ...d, layout: { ...d.layout, background: id } }))}>
              {label}
            </button>
          ))}
        </div>
        <p className="m-note" style={{ marginTop: 8 }}>초대장을 감싸는 폭·여백·배경이에요. 발행·미리보기(특히 데스크톱)에 반영돼요 — 편집 프리뷰는 항상 폰 폭이에요.</p>
      </div>
      <div className="m-group">
        <button type="button" className="design-reset" onClick={resetDesign} disabled={!hasCustomDesign}>
          색상·글씨 초기화
        </button>
        <p className="m-note" style={{ marginTop: 8 }}>색상·글씨 커스터마이즈만 테마 기본값으로 되돌려요. 내용·섹션은 그대로예요.</p>
      </div>
    </>
  );
}

function SectionsPanel({ api }: { api: EditorApi }) {
  const { draft, selectedId, setSelectedId, addSection, changeSectionType, move, del, duplicate, toggleHide, hidden } = api;
  const [pick, setPick] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  // The current theme's own section palette, minus cover (order follows the theme flow).
  const addableTypes = (Object.keys(themeRegistry[draft.theme] ?? {}) as SectionType[]).filter((t) => t !== "cover");
  // Sections the current theme can't render are kept but excluded from preview/publish (see editor-client).
  const canRenderInTheme = (type: SectionType) => !!themeRegistry[draft.theme]?.[type];

  // Touch-capable drag reorder (HTML5 drag doesn't fire on touch): pointer events on the handle,
  // reordering live as the finger passes each row's midpoint.
  const onDragMove = (e: ReactPointerEvent) => {
    if (!dragId) return;
    e.preventDefault();
    const rows = [...(listRef.current?.querySelectorAll(".m-sec") ?? [])] as HTMLElement[];
    let target = rows.findIndex((r) => {
      const b = r.getBoundingClientRect();
      return e.clientY < b.top + b.height / 2;
    });
    if (target === -1) target = rows.length - 1;
    const from = draft.sections.findIndex((s) => s.id === dragId);
    if (from !== -1 && from !== target) move(from, target);
  };
  const endDrag = (e: ReactPointerEvent) => {
    setDragId(null);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* pointer already released */
    }
  };

  return (
    <>
      <div className="m-sec-add-row">
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setPick((v) => !v)}>
          + 섹션 추가
        </button>
      </div>
      {pick && (
        <div className="m-sec-pick" style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "0 0 12px" }}>
          {addableTypes.map((t) => {
            const m = metaFor(t);
            return (
              <button
                key={t}
                type="button"
                onClick={() => { addSection(t); setPick(false); }}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "var(--paper-2, #f0ece4)", border: "1px solid var(--line)", borderRadius: 999, padding: "8px 12px", font: "inherit", fontSize: 13, fontWeight: 600, color: "var(--ink)", cursor: "pointer" }}
              >
                <Icon name={m.icon} width={15} height={15} style={{ flexShrink: 0 }} /> {m.label}
              </button>
            );
          })}
        </div>
      )}
      <div className="m-sec-list" ref={listRef}>
        {draft.sections.map((s) => {
          const m = metaFor(s.type);
          const active = selectedId === s.id;
          return (
            <div
              key={s.id}
              className={`m-sec${active ? " active" : ""}${dragId === s.id ? " dragging" : ""}${!canRenderInTheme(s.type) ? " orphan-sec" : ""}`}
              title={!canRenderInTheme(s.type) ? "이 테마에서는 표시되지 않아요 (다른 테마로 바꾸면 다시 나타나요)" : undefined}
              onClick={() => setSelectedId(s.id)}
            >
              <span
                className="m-sec-drag"
                role="button"
                aria-label="드래그해서 순서 변경"
                title="드래그해서 순서 변경"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  setDragId(s.id);
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    /* capture unsupported — pointermove still bubbles */
                  }
                }}
                onPointerMove={onDragMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
              >
                <Icon name="ic-drag" />
              </span>
              <span className="m-sec-icon">
                <Icon name={m.icon} />
              </span>
              <div className="m-sec-info">
                <TypeMenu
                  current={s.type}
                  options={Array.from(new Set<SectionType>(["cover", ...addableTypes, s.type]))}
                  onChange={(t) => changeSectionType(s.id, t)}
                  triggerClassName="m-sec-type-select"
                />
                <div className="m-sec-type">{s.type}</div>
              </div>
              {!canRenderInTheme(s.type) && <span className="m-sec-orphan-badge">미표시</span>}
              <div className="m-sec-actions" style={{ display: "flex", gap: 2, marginLeft: "auto" }}>
                <button type="button" title="숨김" aria-label="숨김" onClick={(e) => { e.stopPropagation(); toggleHide(s.id); }}>
                  <Icon name={hidden.has(s.id) ? "ic-eye" : "ic-eye-off"} />
                </button>
                <button type="button" title="복제" aria-label="복제" onClick={(e) => { e.stopPropagation(); duplicate(s.id); }}>
                  <Icon name="ic-duplicate" />
                </button>
                {s.type !== "cover" && (
                  <button type="button" title="삭제" aria-label="삭제" onClick={(e) => { e.stopPropagation(); del(s.id); }}>
                    <Icon name="ic-x" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function AnimPanel({ api }: { api: EditorApi }) {
  const { mode, setMode, draft, setDraft } = api;
  return (
    <>
      <div className="m-group">
        <h6>Page Mode</h6>
        <div className="m-radios">
          {(["scroll", "story", "magazine"] as Mode[]).map((m) => (
            <button key={m} type="button" className={`m-radio${mode === m ? " active" : ""}`} onClick={() => setMode(m)}>
              {m === "scroll" ? "Scroll" : m === "story" ? "Story" : "Magazine"}
            </button>
          ))}
        </div>
      </div>
      <div className="m-group">
        <h6>오프닝</h6>
        <div className="m-radios">
          {OPENINGS.map((o) => (
            <button
              key={o.id}
              type="button"
              className={`m-radio${(draft.opening ?? "none") === o.id ? " active" : ""}`}
              onClick={() => setDraft((d) => ({ ...d, opening: o.id === "none" ? undefined : o.id }))}
            >
              {o.label}
            </button>
          ))}
        </div>
        <p className="m-note" style={{ marginTop: 8 }}>초대장을 열면 봉투나 커튼이 열리며 시작해요. 화면을 누르면 바로 넘어가요.</p>
      </div>
      <div className="m-group">
        <h6>떨어지는 효과</h6>
        <div className="m-radios">
          {BG_EFFECTS.map((e) => (
            <button key={e.id} type="button" className={`m-radio${(draft.effect ?? "none") === e.id ? " active" : ""}`} onClick={() => setDraft((d) => ({ ...d, effect: e.id === "none" ? undefined : e.id }))}>
              {e.label}
            </button>
          ))}
        </div>
        <p className="m-note" style={{ marginTop: 8 }}>초대장 위로 천천히 내려요. 기기의 “동작 최소화” 설정을 켜면 보이지 않아요.</p>
        {draft.effect && (
          <div className="m-radios" style={{ marginTop: 10 }}>
            {([[undefined, "전체에"], ["cover", "표지에만"]] as const).map(([id, label]) => (
              <button key={label} type="button" className={`m-radio${draft.effectScope === id ? " active" : ""}`} onClick={() => setDraft((d) => ({ ...d, effectScope: id }))}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="m-group">
        <h6>등장 애니메이션</h6>
        <div className="m-radios">
          {REVEALS.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`m-radio${(draft.reveal ?? "none") === r.id ? " active" : ""}`}
              onClick={() => setDraft((d) => ({ ...d, reveal: r.id }))}
            >
              {r.label}
            </button>
          ))}
        </div>
        <p className="m-note" style={{ marginTop: 8 }}>
          커버는 열자마자, 나머지 섹션은 스크롤하며 나타나요(편집 미리보기는 정지). 기기의 “동작 최소화” 설정은 자동으로 존중해요.
        </p>
      </div>
    </>
  );
}

function TabIcon({ tab }: { tab: MTab }) {
  const common = { className: "ic", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (tab === "content")
    return (
      <svg {...common}>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6M9 13h6M9 17h4" />
      </svg>
    );
  if (tab === "design")
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        <path d="M2 12h20" />
      </svg>
    );
  if (tab === "sections")
    return (
      <svg {...common}>
        <path d="M3 6h18M3 12h18M3 18h18" />
      </svg>
    );
  return (
    <svg {...common}>
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}

function DecorTabs({ tabs }: { tabs: string[] }) {
  const [active, setActive] = useState(0);
  return (
    <div className="m-sh-tabs">
      {tabs.map((t, i) => (
        <button key={t} type="button" className={`m-sh-tab${active === i ? " active" : ""}`} onClick={() => setActive(i)}>
          {t}
        </button>
      ))}
    </div>
  );
}


