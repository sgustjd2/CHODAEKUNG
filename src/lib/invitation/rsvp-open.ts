import type { Section } from "./types";

/** Bridge so RSVP-style section buttons (참석/불참, accept/decline CTAs) open the ShareBar's RSVP
 * modal — the one place that actually submits — instead of only toggling a visual selection. */
export const RSVP_OPEN_EVENT = "chodaekung:rsvp:open";

export function openRsvpModal(choice?: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(RSVP_OPEN_EVENT, { detail: { choice } }));
}

/** Does anything on the page collect or show attendance? Without one, the share bar offers no RSVP button.
 * The attendee list and a details section's participant block count: only that button fills them. */
export function collectsRsvp(sections: Section[]): boolean {
  return sections.some((s) => s.type === "rsvp" || s.type === "accept" || s.type === "attendees" || (s.type === "details" && !!s.content.party));
}
