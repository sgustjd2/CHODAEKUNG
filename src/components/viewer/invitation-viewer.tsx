import { Fragment } from "react";
import type { ComponentType, CSSProperties, ReactNode } from "react";
import type { AttendeesContent, ContactContent, CoverContent, DdayContent, GuestbookContent, GuestPhotosContent, Invitation, VideoContent, InterviewContent, ProfileContent, FamilyContent } from "@/lib/invitation/types";
import { themeRegistry } from "./section-registry";
import { GenericCover } from "./sections/generic-cover";
import { DdaySection } from "./sections/dday";
import { GuestbookSection } from "./sections/guestbook";
import { ContactSection } from "./sections/contact";
import { AttendeesSection } from "./sections/attendees";
import { GuestPhotosSection } from "./sections/guest-photos";
import { invitationMeta, lineText } from "@/lib/invitation/meta";
import { ShareBar } from "./share-bar";
import { ViewPing } from "./view-ping";
import { Reveal } from "./reveal";
import { EditContext, TextStyleContext } from "./editable";
import { BgEffectLayer } from "./bg-effect";
import { VideoSection } from "./sections/video";
import { GuestGreeting } from "./guest-greeting";
import { InterviewSection } from "./sections/interview";
import { ProfileSection } from "./sections/profile";
import { FamilySection } from "./sections/family";
import { EnvelopeOpening } from "./envelope-opening";
import { FontLink } from "./font-link";
import { LightboxRoot } from "./lightbox";
import { fontById } from "@/lib/invitation/fonts";
import { DARK_THEMES, accentOn, accentVars, isDarkSurface, readableBg, surfaceVars } from "@/lib/invitation/contrast";
import { collectsRsvp } from "@/lib/invitation/rsvp-open";
import { publicNameMode } from "@/lib/invitation/public-names";

/** The surface a custom accent's TEXT sits on, per theme — what accentVars() makes it legible against.
 * Dark themes: their base --iv-bg. Light themes: the tightest common text surface (tinted section, cute's
 * eyebrow pill, editorial's cream paper, timeline's gold cost card), so the derived shade clears AA
 * everywhere on that theme. */
const THEME_TEXT_BG: Partial<Record<string, string>> = {
  romantic: "#FEF9F9",
  minimal: "#FAFAFC",
  cute: "#FBE9E7",
  editorial: "#F2EFE9",
  timeline: "#FCECC4", // the gold cost card
  battle: "#1A1A2E",
  gaming: "#14101E",
  developer: "#0D0F0A",
};

/** Venue name for the calendar entry, from the first location section's title (else empty). */
function eventLocationOf(inv: Invitation): string {
  const loc = inv.sections.find((s) => s.type === "location");
  return loc && "title" in loc.content ? lineText(loc.content.title) : "";
}

/** RSVP response options: from the rsvp section, else the accept CTA, else a sensible default. */
function rsvpOptions(inv: Invitation): string[] {
  const r = inv.sections.find((s) => s.type === "rsvp");
  if (r && r.type === "rsvp" && r.content.options.length) return r.content.options;
  const a = inv.sections.find((s) => s.type === "accept");
  if (a && a.type === "accept") return [a.content.accept, a.content.decline];
  return ["참석", "미정", "불참"];
}

/**
 * Renders a published invitation from its structured data (sections[] + theme).
 * `contained` fits it inside a positioned box (editor preview) instead of the viewport.
 */
export function InvitationViewer({
  invitation,
  contained,
  preview,
  onEdit,
  onSelectSection,
  onSelectField,
  selectedId,
  templateDefaults,
}: {
  invitation: Invitation;
  contained?: boolean;
  /** Full preview (new-tab, pre-publish): animations play, but no view-count ping or real RSVP write. */
  preview?: boolean;
  /** Editor-only: enables inline WYSIWYG editing of tagged text (commits field edits to the draft).
   * `asLines` marks a rich Line[] field (title/body) vs a plain string. */
  onEdit?: (secId: string, path: string, value: string, asLines: boolean) => void;
  /** Editor-only: focusing an inline field selects its section, so the side panel follows the preview. */
  onSelectSection?: (secId: string) => void;
  /** Editor-only: focusing an inline field reports (secId, path) so the per-field style controls target it. */
  onSelectField?: (secId: string, path: string) => void;
  /** Editor-only: the currently selected section id — highlights that section in the contained preview. */
  selectedId?: string;
  /** Editor-only: the template a fresh invitation was seeded from. Fields still matching it render as
   * gray "example" hints (see Editable). Undefined for existing/blank starts. */
  templateDefaults?: Invitation | null;
}) {
  const set = themeRegistry[invitation.theme] ?? themeRegistry.romantic!;
  // A D-day section counts down on its own, so the date card leaves its countdown out.
  const hasDday = invitation.sections.some((s) => s.type === "dday");
  // Reveal animation plays on the public page and full preview; the in-editor phone preview (contained) stays static.
  const reveal = invitation.reveal ?? "none";
  const animate = !contained && reveal !== "none";
  // Shared-frame layout (theme-agnostic): column width + backdrop. Full-bleed in the
  // contained editor frame, so these apply on the published/preview page.
  const lw = invitation.layout?.width;
  const layoutStyle: CSSProperties | undefined =
    lw === "narrow" ? ({ ["--iv-w"]: "392px" } as CSSProperties) : lw === "wide" ? ({ ["--iv-w"]: "512px" } as CSSProperties) : undefined;
  const bg = invitation.layout?.background;
  // User customizations, applied as CSS-var overrides on the invitation root — one place that
  // covers the contained editor preview, the full preview and the published page. Every theme's
  // CSS reads these vars (--wax = accent, --font-* = Korean text font, --ink = body text color).
  const font = fontById(invitation.font);
  // Per-field font overrides (section.style.text[*].font) each need their Google font loaded too.
  const fieldFonts = new Set<string>();
  for (const s of invitation.sections) {
    const text = s.style?.text;
    if (!text) continue;
    for (const ts of Object.values(text)) {
      const g = ts.font ? fontById(ts.font)?.google : undefined;
      if (g && g !== font?.google) fieldFonts.add(g);
    }
  }
  const vars: Record<string, string> = {};
  // A custom page background (bgColor) is what accent text actually sits on; else the theme's surface.
  const darkTheme = DARK_THEMES.has(invitation.theme);
  const bgColor = readableBg(invitation.bgColor, darkTheme);
  const pageBg = bgColor || THEME_TEXT_BG[invitation.theme] || "#FFFFFF";
  // Custom accent → ALL accent tokens from one derivation (fill, ink, hover, on-page text, deep, light),
  // each AA for its role. Inline, so it outranks the theme's default-palette remaps in viewer.css.
  if (invitation.accent) Object.assign(vars, accentVars(invitation.accent, pageBg));
  if (font?.google) {
    // Only override for non-default fonts (default Pretendard needs no change / no load).
    vars["--font-ko"] = font.stack;
    vars["--font-serif"] = font.stack;
    vars["--font-display"] = font.stack;
    vars["--font-body"] = font.stack;
  }
  // A changed paper needs matching text, cards and accents (dark themes keep their own).
  if (bgColor && !darkTheme) Object.assign(vars, surfaceVars(bgColor, invitation.accent), { color: "var(--ink)" });
  // A picked text colour is nudged until it reads on the page; dark themes keep their own inks.
  if (invitation.textColor && !darkTheme) {
    Object.assign(vars, { "--ink": accentOn(invitation.textColor, vars["--card"] && isDarkSurface(pageBg) ? vars["--card"] : pageBg), color: "var(--ink)" });
  }
  if (invitation.fontScale && invitation.fontScale !== 1) vars["--iv-fs"] = String(invitation.fontScale);
  if (invitation.letterSpacing) vars["--iv-ls"] = `${invitation.letterSpacing}em`;
  if (invitation.lineHeight && invitation.lineHeight !== 1) vars["--iv-lh"] = String(invitation.lineHeight);
  if (bgColor) vars["--iv-bg"] = bgColor;
  const base = contained ? undefined : layoutStyle;
  const rootStyle: CSSProperties | undefined =
    base || Object.keys(vars).length ? ({ ...base, ...vars } as CSSProperties) : undefined;
  // The invitation body is the page's main landmark on the full/public viewer (screen-reader nav);
  // the editor's contained preview stays a plain div — it lives inside the editor app's own layout.
  const Doc = contained ? "div" : "main";
  return (
    <div
      className={`iv t-${invitation.theme}${contained ? " iv-contained" : ""}`}
      data-bg={!contained && bg && bg !== "soft" ? bg : undefined}
      data-pattern={invitation.pattern}
      data-tone={(invitation.sections.find((s) => s.type === "cover")?.content as CoverContent | undefined)?.tone}
      data-surface={bgColor && !darkTheme ? (isDarkSurface(bgColor) ? "dark" : "light") : undefined}
      style={rootStyle}
    >
      <FontLink google={font?.google} />
      {[...fieldFonts].map((g) => (
        <FontLink key={g} google={g} />
      ))}
      {animate && (
        <noscript>
          <style>{`.iv-reveal{opacity:1!important;transform:none!important;filter:none!important}`}</style>
        </noscript>
      )}
      {!contained && invitation.opening && <EnvelopeOpening variant={invitation.opening} title={invitationMeta(invitation).title} />}
      {invitation.effect && invitation.effectScope !== "cover" && <BgEffectLayer effect={invitation.effect} />}
      <Doc className="iv-doc">
        {!contained && <GuestGreeting />}
        {invitation.sections.map((s, i) => {
          // Cover with a non-theme layout uses the shared GenericCover; everything else the theme renderer.
          const useGeneric = s.type === "cover" && !!(s.content as CoverContent).layout && (s.content as CoverContent).layout !== "theme";
          const Renderer = set[s.type] as ComponentType<{ content: unknown; index?: number; target?: string; slug?: string; preview?: boolean; capacity?: number }> | undefined;
          let node: ReactNode = useGeneric ? (
            <GenericCover content={s.content as CoverContent} />
          ) : s.type === "dday" ? (
            // Live countdown needs the invitation's canonical datetime, which the registry render can't pass.
            <DdaySection content={s.content as DdayContent} target={invitation.eventStart} />
          ) : s.type === "countdown" || s.type === "date" ? (
            // Same: the countdown blocks and the date cards' D-day tick from the invitation's eventStart.
            Renderer ? <Renderer content={s.type === "date" && hasDday ? { ...(s.content as object), countdown: undefined } : s.content} index={i} target={invitation.eventStart} /> : null
          ) : s.type === "guestbook" ? (
            // Guestbook needs the slug (DB reads/writes) + preview flag, which the registry render can't pass.
            <GuestbookSection content={s.content as GuestbookContent} slug={invitation.slug} preview={preview || contained} />
          ) : s.type === "contact" ? (
            <ContactSection content={s.content as ContactContent} editing={contained} />
          ) : s.type === "family" ? (
            <FamilySection content={s.content as FamilyContent} editing={contained} />
          ) : s.type === "interview" ? (
            <InterviewSection content={s.content as InterviewContent} editing={contained} />
          ) : s.type === "profile" ? (
            <ProfileSection content={s.content as ProfileContent} editing={contained} />
          ) : s.type === "video" ? (
            <VideoSection content={s.content as VideoContent} editing={contained} />
          ) : s.type === "attendees" ? (
            <AttendeesSection content={s.content as AttendeesContent} slug={invitation.slug} preview={preview || contained} />
          ) : s.type === "guestPhotos" ? (
            <GuestPhotosSection content={s.content as GuestPhotosContent} slug={invitation.slug} preview={preview || contained} />
          ) : s.type === "details" && Renderer ? (
            // The details party block (avatars + N명 확정) is live-RSVP-driven on the published page,
            // so it needs the slug + preview flag + capacity (for "자리 남음"), like attendees.
            <Renderer content={s.content} index={i} slug={invitation.slug} preview={preview || contained} capacity={invitation.capacity} />
          ) : Renderer ? (
            <Renderer content={s.content} index={i} />
          ) : null;
          if (!node) return null;
          // "표지만": the effect layer lives inside the cover instead of over the whole screen
          if (s.type === "cover" && invitation.effect && invitation.effectScope === "cover") {
            node = (
              <div className="iv-fx-host">
                {node}
                <BgEffectLayer effect={invitation.effect} />
              </div>
            );
          }
          // Per-section color overrides (on top of the invitation-wide vars): same CSS vars,
          // scoped to this one section's wrapper.
          const st = s.style;
          const secBg = readableBg(st?.bg, darkTheme);
          const secVars: CSSProperties | undefined =
            st && (st.accent || secBg)
              ? ({
                  ...(secBg && !darkTheme
                    ? { ...surfaceVars(secBg, st.accent ?? invitation.accent), color: "var(--ink)" }
                    : st.accent
                      ? accentVars(st.accent, secBg || pageBg)
                      : null),
                  ...(secBg ? { background: secBg } : null),
                } as CSSProperties)
              : undefined;
          const secSurface = secBg && !darkTheme ? (isDarkSurface(secBg) ? "dark" : "light") : undefined;
          // In the editor preview (contained), wrap each section so the editor can scroll to it
          // (section-list click) and target inline edits. Public viewer DOM stays unchanged
          // unless the section carries a per-section override (then it gets a vars wrapper).
          const textStyles = s.style?.text ?? null;
          if (contained) {
            return (
              <div key={s.id} data-sec-id={s.id} className={`iv-secwrap${selectedId === s.id ? " selected" : ""}`} data-surface={secSurface} style={secVars}>
                <TextStyleContext.Provider value={textStyles}>
                  {onEdit ? (
                    <EditContext.Provider
                      value={{
                        secId: s.id,
                        onEdit,
                        onSelect: onSelectSection,
                        onSelectField,
                        content: s.content,
                        defaultContent: templateDefaults?.sections.find((d) => d.id === s.id)?.content,
                      }}
                    >
                      {node}
                    </EditContext.Provider>
                  ) : (
                    node
                  )}
                </TextStyleContext.Provider>
              </div>
            );
          }
          // Public page: only wrap in a style provider when this section actually carries field styles.
          const styled = textStyles ? <TextStyleContext.Provider value={textStyles}>{node}</TextStyleContext.Provider> : node;
          const inner = secVars ? <div className="iv-secvars" data-surface={secSurface} style={secVars}>{styled}</div> : styled;
          // The cover is on screen from the start: its intro is CSS, not the scroll reveal.
          if (animate && s.type === "cover") return <div key={s.id} className="iv-intro">{inner}</div>;
          return animate ? (
            <Reveal key={s.id} anim={reveal} index={i}>
              {inner}
            </Reveal>
          ) : (
            <Fragment key={s.id}>{inner}</Fragment>
          );
        })}
      </Doc>

      <ShareBar
        slug={invitation.slug}
        shareCta={invitation.shareCta}
        options={rsvpOptions(invitation)}
        collects={collectsRsvp(invitation.sections)}
        preview={preview}
        contained={contained}
        share={invitationMeta(invitation)}
        eventStart={invitation.eventStart}
        eventLocation={eventLocationOf(invitation)}
        publicName={publicNameMode(invitation)}
        capacity={invitation.capacity}
      />
      {!contained && !preview && <ViewPing slug={invitation.slug} />}
      <LightboxRoot />
    </div>
  );
}
