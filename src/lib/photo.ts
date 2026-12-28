import type { CoverLayout, ThemeId } from "@/lib/invitation/types";

/**
 * Resolve an image reference to a URL. Uploaded images are stored as full URLs (Supabase Storage);
 * bundled demo photos are stored as bare names under /public/assets/photos/<name>.jpg.
 */
export function photoUrl(src: string): string {
  return /^https?:\/\//.test(src) ? src : `/assets/photos/${src}.jpg`;
}

/** Theme covers that paint a photo in their own ("theme") layout. The others (timeline/cute/developer)
 * are text/badge covers, so a photo only shows there through a photo layout. */
const THEME_COVER_SHOWS_PHOTO: Record<ThemeId, boolean> = {
  romantic: true, minimal: true, battle: true, editorial: true, gaming: true,
  timeline: false, cute: false, developer: false,
};
export function coverShowsPhoto(theme: ThemeId, layout?: CoverLayout): boolean {
  return (layout ?? "theme") !== "theme" || THEME_COVER_SHOWS_PHOTO[theme];
}
/** Only these themes draw the venue photo. */
export function locationShowsPhoto(theme: ThemeId): boolean {
  return theme === "cute" || theme === "editorial";
}
