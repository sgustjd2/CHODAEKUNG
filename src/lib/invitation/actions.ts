"use server";

import { upsertInvitation, submitRsvp, listRsvps, listRsvpsByOwner, listMyInvitations, getOwnedInvitation, deleteInvitation, submitGuestbookEntry, listGuestbook, listAttendees, attendingHeadcount, type Visibility } from "./store";
import { listGuestPhotos, deleteGuestPhoto } from "./guest-photos";
import { getServiceClient, isDbEnabled } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/db/supabase-server";
import type { Invitation, ThemeId } from "./types";
import { cleanPassword, isOwnMediaPath, LIMITS, reusesSlug, validatePublish } from "./validate";
import { hashPassword, unlock } from "./lock";

function randomSlug(): string {
  return "inv-" + Math.random().toString(36).slice(2, 10);
}

/**
 * Publish (create or update) an invitation.
 * - With an `editToken`, or signed in as the owner of `slug` → updates that invitation (the store checks
 *   the right to), so its owner keeps the same link from any device.
 * - Otherwise → creates a fresh, unique slug so we never clobber a sample or someone else's row,
 *   and returns the new slug + its secret edit token (the caller stores it as link-based ownership).
 */
export async function publishInvitationAction(input: {
  slug: string;
  title: string;
  theme: ThemeId;
  data: Invitation;
  visibility: Visibility;
  editToken?: string;
  /** New password; "" takes the lock off; leave out to keep it as it is. */
  password?: string;
}): Promise<{ ok: true; slug: string; editToken: string; url: string; updatedAt: string; visibility: Visibility } | { ok: false; error: string }> {
  // No login required to publish, so this is a public write: bound its size, reject unknown enums.
  const v = validatePublish(input);
  if (!v.ok) return v;
  const password = input.password === undefined ? undefined : cleanPassword(String(input.password));
  if (password && (password.length < LIMITS.passwordMin || password.length > LIMITS.passwordMax))
    return { ok: false, error: `비밀번호는 ${LIMITS.passwordMin}~${LIMITS.passwordMax}자로 넣어 주세요` };
  const lockHash = password === undefined ? undefined : password ? hashPassword(password) : null;
  const user = await getCurrentUser();
  const owns = !input.editToken && !!user && !!(await getOwnedInvitation(input.slug, user.id));
  const slug = reusesSlug(input.slug, input.editToken, owns) ? input.slug : randomSlug();
  const data: Invitation = { ...input.data, slug };
  const res = await upsertInvitation({ slug, title: v.value.title, theme: v.value.theme, data, visibility: v.value.visibility, editToken: input.editToken, ownerId: user?.id, lockHash });
  if (!res.ok) return res;
  return { ok: true, slug, editToken: res.editToken, url: `/i/${slug}`, updatedAt: res.updatedAt, visibility: res.visibility };
}

/** Invitations owned by the signed-in user (dashboard). */
export async function listMyInvitationsAction() {
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "로그인이 필요해요" };
  return { ok: true as const, invitations: await listMyInvitations(user.id) };
}

/** Load one of the signed-in user's invitations for editing (data + title). */
export async function getInvitationForEditAction(slug: string) {
  const user = await getCurrentUser();
  if (!user) return { ok: false as const };
  const inv = await getOwnedInvitation(slug, user.id);
  return inv ? { ok: true as const, data: inv.data, title: inv.title, visibility: inv.visibility, updatedAt: inv.updatedAt, locked: inv.locked } : { ok: false as const };
}

/** Duplicate one of the signed-in user's invitations into a fresh draft copy. */
export async function duplicateInvitationAction(sourceSlug: string) {
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "로그인이 필요해요" };
  const src = await getOwnedInvitation(sourceSlug, user.id);
  if (!src) return { ok: false as const, error: "복제할 초대장을 찾을 수 없어요" };
  const slug = randomSlug();
  const data: Invitation = { ...src.data, slug };
  const res = await upsertInvitation({ slug, title: `${src.title} (사본)`, theme: src.theme, visibility: "draft", data, ownerId: user.id });
  return res.ok ? { ok: true as const, slug } : { ok: false as const, error: res.error };
}

/** Delete one of the signed-in user's invitations (and its RSVPs). */
export async function deleteInvitationAction(slug: string) {
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "로그인이 필요해요" };
  return deleteInvitation(slug, user.id);
}

/** A guest's try at a locked invitation. The page redraws itself once the cookie is set. */
export async function unlockInvitationAction(_prev: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const res = await unlock(String(form.get("slug") ?? ""), String(form.get("password") ?? "").slice(0, LIMITS.passwordMax));
  return res.ok ? {} : { error: res.error };
}

/** Guest RSVP submission from a published invitation. */
export async function submitRsvpAction(slug: string, entry: { name: string; response: string; guests?: number; message?: string }) {
  return submitRsvp(slug, entry);
}

/** Public: post a guestbook message to a live invitation. */
export async function submitGuestbookAction(slug: string, entry: { name: string; message: string }) {
  return submitGuestbookEntry(slug, entry);
}

/** Public: read a live invitation's guestbook messages. */
export async function listGuestbookAction(slug: string) {
  return { ok: true as const, rows: await listGuestbook(slug) };
}

/** Public: names of confirmed attendees (참석) for the on-invite roster. */
export async function listAttendeesAction(slug: string) {
  return { ok: true as const, names: await listAttendees(slug) };
}

/** Public: confirmed-attendee headcount, for the 정원(capacity) 마감 display in the RSVP bar. */
export async function attendingCountAction(slug: string) {
  return { ok: true as const, count: await attendingHeadcount(slug) };
}

/** Owner-only RSVP list (verifies the invitation's edit token). */
export async function listRsvpsAction(slug: string, editToken: string) {
  return listRsvps(slug, editToken);
}

/** Owner-only RSVP list for the signed-in account (dashboard → /rsvp?slug=…). */
export async function listMyRsvpsAction(slug: string) {
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "로그인이 필요해요" };
  return listRsvpsByOwner(slug, user.id);
}

/** Photos guests sent: for the owning account, or the edit token of an ownerless invitation. */
export async function listGuestPhotosAction(slug: string, editToken?: string) {
  return listGuestPhotos(slug, { ownerId: (await getCurrentUser())?.id, editToken });
}

export async function deleteGuestPhotoAction(slug: string, name: string, editToken?: string) {
  return deleteGuestPhoto(slug, name, { ownerId: (await getCurrentUser())?.id, editToken });
}

/** The signed-in user's uploaded photos (media library), newest first. */
export async function listMyMediaAction() {
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "로그인이 필요해요" };
  if (!isDbEnabled()) return { ok: false as const, error: "백엔드가 설정되지 않았어요" };
  const bucket = getServiceClient().storage.from("invite-photos");
  const prefix = `u/${user.id}`;
  const { data, error } = await bucket.list(prefix, { limit: 200, sortBy: { column: "created_at", order: "desc" } });
  if (error) return { ok: false as const, error: error.message };
  const items = (data ?? [])
    .filter((o) => o.id) // files carry an id; folder placeholders don't
    .map((o) => ({ path: `${prefix}/${o.name}`, url: bucket.getPublicUrl(`${prefix}/${o.name}`).data.publicUrl }));
  return { ok: true as const, items };
}

/** Delete one of the signed-in user's uploaded photos (path must be under their folder). */
export async function deleteMediaAction(path: string) {
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "로그인이 필요해요" };
  if (!isOwnMediaPath(path, user.id)) return { ok: false as const, error: "권한이 없어요" }; // exactly u/<id>/<file> — no ".." escape
  const { error } = await getServiceClient().storage.from("invite-photos").remove([path]);
  return error ? { ok: false as const, error: error.message } : { ok: true as const };
}

/** Count one view (fire-and-forget from the public viewer). No-op if unconfigured/pre-migration. */
export async function bumpViewAction(slug: string) {
  if (!isDbEnabled()) return;
  try {
    await getServiceClient().rpc("increment_views", { p_slug: slug });
  } catch {
    /* rpc missing (migration not run) — ignore */
  }
}
