import { getServiceClient, isDbEnabled } from "@/lib/db/client";
import { getSampleOrNull } from "./samples";
import type { Invitation, ThemeId } from "./types";
import { canManage, validateGuestbook, validateRsvp } from "./validate";
import { publicNames } from "./public-names";
import { isClosed } from "./closing";
import { removeGuestPhotos } from "./guest-photos";
import { mayEnter } from "./lock";

/**
 * Invitation data layer. When Supabase is configured, reads/writes the DB; otherwise falls back to
 * the bundled samples (so the app runs with no backend). Server-only — uses the service role.
 */

export type Visibility = "draft" | "unlisted" | "published";

export type RsvpRow = { id: string; name: string; response: string; guests: number; message: string; createdAt: string };
export type GuestbookRow = { id: string; name: string; message: string; createdAt: string };

/**
 * A guest-facing DB write failed. Log the real cause server-side and hand the guest a
 * friendly message — never leak Postgres internals (e.g. a missing-table/schema error)
 * to an end user filling in an RSVP or guestbook message.
 */
function writeFailed(where: string, error: { message: string }): { ok: false; error: string } {
  console.error(`[chodaekung] ${where} failed:`, error.message);
  return { ok: false, error: "일시적인 문제로 저장하지 못했어요. 잠시 후 다시 시도해주세요." };
}

/** Is this invitation live (published/unlisted, not yet closed) and open to this visitor? Gates the public
 * guestbook read/write and the headcount. */
async function isLiveInvitation(slug: string): Promise<boolean> {
  const { data } = await getServiceClient().from("invitations").select("visibility, data").eq("slug", slug).maybeSingle();
  return !!data && (data.visibility === "published" || data.visibility === "unlisted") && !isClosed(data.data as Invitation) && (await mayEnter(slug));
}

/** Public: post a congratulatory message to a live invitation's guestbook. */
export async function submitGuestbookEntry(slug: string, entry: { name: string; message: string }): Promise<{ ok: boolean; error?: string }> {
  const v = validateGuestbook(entry); // public write — bound + trim before it is shown on the invitation
  if (!v.ok) return v;
  if (!isDbEnabled()) return { ok: false, error: "백엔드가 아직 설정되지 않았어요" };
  if (!(await isLiveInvitation(slug))) return { ok: false, error: "마감됐거나 발행되지 않은 초대장이에요" };
  const { error } = await getServiceClient().from("guestbook").insert({ invitation_slug: slug, name: v.value.name, message: v.value.message });
  return error ? writeFailed("guestbook insert", error) : { ok: true };
}

/** Public: who RSVP'd 참석 to a live invitation, cut down to what that invitation shows (see publicNames).
 * Guests/message stay owner-only. */
export async function listAttendees(slug: string): Promise<string[]> {
  if (!isDbEnabled()) return [];
  const { data: inv } = await getServiceClient().from("invitations").select("visibility, data").eq("slug", slug).maybeSingle();
  if (!inv || (inv.visibility !== "published" && inv.visibility !== "unlisted") || isClosed(inv.data as Invitation) || !(await mayEnter(slug))) return [];
  const { data, error } = await getServiceClient()
    .from("rsvps")
    .select("name, response, created_at")
    .eq("invitation_slug", slug)
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) return [];
  // A guest may RSVP more than once (resubmit, or change their mind). Rows are newest-first,
  // so the first one seen per name is their latest answer — dedupe by name and keep a person
  // only while their most recent response is 참석 (a later 불참/미정 drops them from the roster).
  const seen = new Set<string>();
  const attending: string[] = [];
  for (const r of data ?? []) {
    const name = r.name?.trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    if (r.response === "참석") attending.push(name);
  }
  return publicNames(inv.data as Invitation, attending); // cut after de-duping by full name
}

/** Public: read a live invitation's guestbook messages (newest first). */
export async function listGuestbook(slug: string): Promise<GuestbookRow[]> {
  if (!isDbEnabled()) return [];
  if (!(await isLiveInvitation(slug))) return [];
  const { data, error } = await getServiceClient()
    .from("guestbook")
    .select("id, name, message, created_at")
    .eq("invitation_slug", slug)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return [];
  return (data ?? []).map((r) => ({ id: r.id, name: r.name, message: r.message, createdAt: r.created_at }));
}

/**
 * Public read for the share page: a live (published/unlisted) DB row, or null (→ 404).
 * With a DB, the DB is the source of truth — an unknown/deleted/draft slug is not found
 * (never a stray sample). With no DB (local/demo), only curated sample slugs resolve.
 */
export async function getPublishedInvitation(slug: string): Promise<Invitation | null> {
  if (isDbEnabled()) {
    return publishedFromRow(await getServiceClient().from("invitations").select("data, visibility").eq("slug", slug).maybeSingle());
  }
  const sample = getSampleOrNull(slug);
  return sample && { ...sample, closeAfterDays: "never" }; // a demo never closes as its made-up date passes
}

/**
 * The public invitation from its row read — `null` means genuinely not there (→ 404). A DB ERROR is not
 * "not found": it used to be, so during any Supabase blip every shared link told guests the invitation
 * doesn't exist, and a 404 is what link scrapers (the KakaoTalk preview) and crawlers remember as gone.
 * Throw instead, so the page shows its retryable error screen (HTTP 500) and the OG route doesn't serve
 * a generic card that could be cached as the link's preview.
 */
export function publishedFromRow(res: {
  data: { data: unknown; visibility: string } | null;
  error: { message: string } | null;
}): Invitation | null {
  if (res.error) throw new Error(`invitation read failed: ${res.error.message}`);
  return res.data && res.data.visibility !== "draft" ? (res.data.data as Invitation) : null;
}

/** May this invitation appear in search results? Only ones explicitly published as Public
 * (visibility "published") — unlisted/draft rows, and samples/local-demo, stay out, upholding
 * the "검색 노출 없음" promise for the recommended (unlisted) sharing mode. */
export async function isInvitationIndexable(slug: string): Promise<boolean> {
  if (!isDbEnabled()) return false; // samples / local demo — never index
  const { data } = await getServiceClient().from("invitations").select("visibility").eq("slug", slug).maybeSingle();
  return data?.visibility === "published";
}

/**
 * Create or update an invitation. New slug → creates and returns a fresh `editToken`.
 * Existing slug → requires `canManage`: the owning account, or the `editToken` if it has no account.
 */
export async function upsertInvitation(rec: {
  slug: string;
  title: string;
  theme: ThemeId;
  visibility: Visibility;
  data: Invitation;
  editToken?: string;
  ownerId?: string;
  /** A new password hash, null to take the lock off, undefined to leave it as it is. */
  lockHash?: string | null;
}): Promise<{ ok: true; editToken: string; updatedAt: string; visibility: Visibility } | { ok: false; error: string }> {
  if (!isDbEnabled()) return { ok: false, error: "백엔드가 아직 설정되지 않았어요 (.env.local의 Supabase 키 필요)" };
  const db = getServiceClient();

  const { data: existing } = await db.from("invitations").select("edit_token, owner_id").eq("slug", rec.slug).maybeSingle();
  if (existing) {
    if (!canManage(existing, rec.ownerId, rec.editToken)) return { ok: false, error: "이 초대장을 편집할 권한이 없어요" };
    const patch: Record<string, unknown> = { title: rec.title, theme: rec.theme, visibility: rec.visibility, data: rec.data, updated_at: new Date().toISOString() };
    if (rec.lockHash !== undefined) patch.lock_hash = rec.lockHash;
    if (rec.ownerId && !existing.owner_id) patch.owner_id = rec.ownerId; // claim ownership on first authed publish
    const { data: saved, error } = await db.from("invitations").update(patch).eq("slug", rec.slug).select("updated_at, visibility").single();
    return error || !saved ? { ok: false, error: error?.message ?? "저장 실패" } : { ok: true, editToken: rec.editToken ?? "", updatedAt: saved.updated_at, visibility: saved.visibility };
  }

  const { data: created, error } = await db
    .from("invitations")
    .insert({ slug: rec.slug, title: rec.title, theme: rec.theme, visibility: rec.visibility, data: rec.data, owner_id: rec.ownerId ?? null, ...(rec.lockHash && { lock_hash: rec.lockHash }) })
    .select("edit_token, updated_at, visibility")
    .single();
  return error || !created ? { ok: false, error: error?.message ?? "생성 실패" } : { ok: true, editToken: created.edit_token, updatedAt: created.updated_at, visibility: created.visibility };
}

/** Read an invitation the given account owns (for duplicate/manage); null if not found or not owned. */
export async function getOwnedInvitation(
  slug: string,
  ownerId: string,
): Promise<{ title: string; theme: ThemeId; visibility: Visibility; data: Invitation; updatedAt: string; locked: boolean } | null> {
  if (!isDbEnabled()) return null;
  const { data } = await getServiceClient().from("invitations").select("title, theme, visibility, data, owner_id, updated_at, lock_hash").eq("slug", slug).maybeSingle();
  if (!data || data.owner_id !== ownerId) return null;
  return { title: data.title, theme: data.theme as ThemeId, visibility: data.visibility as Visibility, data: data.data as Invitation, updatedAt: data.updated_at, locked: !!data.lock_hash };
}

/** Delete an invitation and its RSVP rows (owner-only). */
export async function deleteInvitation(slug: string, ownerId: string): Promise<{ ok: boolean; error?: string }> {
  if (!isDbEnabled()) return { ok: false, error: "백엔드가 아직 설정되지 않았어요" };
  const db = getServiceClient();
  const { data: inv } = await db.from("invitations").select("owner_id").eq("slug", slug).maybeSingle();
  if (!inv) return { ok: false, error: "초대장을 찾을 수 없어요" };
  if (inv.owner_id !== ownerId) return { ok: false, error: "권한이 없어요" };
  await db.from("rsvps").delete().eq("invitation_slug", slug);
  const { error } = await db.from("invitations").delete().eq("slug", slug);
  if (error) return { ok: false, error: error.message };
  await removeGuestPhotos(slug);
  return { ok: true };
}

export type MyInvitation = { slug: string; title: string; theme: string; visibility: Visibility; img: string; updatedAt: string; views: number; rsvpCount: number; closed: boolean };

/** Invitations owned by a user, newest first, with view + RSVP counts (for the dashboard). */
export async function listMyInvitations(ownerId: string): Promise<MyInvitation[]> {
  if (!isDbEnabled()) return [];
  const db = getServiceClient();
  type Row = { slug: string; title: string; theme: string; visibility: Visibility; data: Invitation; updated_at: string; views?: number };
  // Try selecting `views`; fall back if the column isn't there yet (migration 0003 not run).
  let rows: Row[] | null = null;
  const a = await db.from("invitations").select("slug, title, theme, visibility, data, updated_at, views").eq("owner_id", ownerId).order("updated_at", { ascending: false });
  if (!a.error) rows = a.data as unknown as Row[];
  else {
    const b = await db.from("invitations").select("slug, title, theme, visibility, data, updated_at").eq("owner_id", ownerId).order("updated_at", { ascending: false });
    if (!b.error) rows = b.data as unknown as Row[];
  }
  if (!rows) return [];

  const slugs = rows.map((r) => r.slug);
  const rsvpCounts: Record<string, number> = {};
  if (slugs.length) {
    const { data: rs } = await db.from("rsvps").select("invitation_slug").in("invitation_slug", slugs);
    for (const r of rs ?? []) rsvpCounts[r.invitation_slug] = (rsvpCounts[r.invitation_slug] ?? 0) + 1;
  }

  return rows.map((r) => {
    const inv = r.data as Invitation;
    const cover = inv?.sections?.find((s) => s.type === "cover");
    const img = cover && "image" in cover.content ? (cover.content.image as string) || "hero_flatlay" : "hero_flatlay";
    return {
      slug: r.slug,
      title: r.title,
      theme: r.theme,
      visibility: r.visibility,
      img,
      updatedAt: r.updated_at,
      views: r.views ?? 0,
      rsvpCount: rsvpCounts[r.slug] ?? 0,
      closed: isClosed(inv),
    };
  });
}

/** Deduped latest RSVP per guest (newest-first, name-keyed). Shared by the headcount + capacity checks. */
async function latestRsvpPerGuest(slug: string): Promise<{ name: string; response: string; guests: number }[]> {
  const { data } = await getServiceClient()
    .from("rsvps")
    .select("name, response, guests, created_at")
    .eq("invitation_slug", slug)
    .order("created_at", { ascending: false })
    .limit(1000);
  const seen = new Set<string>();
  const out: { name: string; response: string; guests: number }[] = [];
  for (const r of data ?? []) {
    const name = (r.name ?? "").trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    out.push({ name, response: r.response, guests: Math.max(1, r.guests ?? 1) });
  }
  return out;
}

/** Public: confirmed-attendee headcount (sum of 동반 인원 for everyone whose latest answer is 참석).
 * Drives the 정원(capacity) 마감 display. 0 when there's no backend or the invite isn't live. */
export async function attendingHeadcount(slug: string): Promise<number> {
  if (!isDbEnabled()) return 0;
  if (!(await isLiveInvitation(slug))) return 0;
  return (await latestRsvpPerGuest(slug)).filter((r) => r.response === "참석").reduce((n, r) => n + r.guests, 0);
}

/** Guest RSVP submission (anonymous). The invitation must be live. */
export async function submitRsvp(slug: string, entry: { name: string; response: string; guests?: number; message?: string }): Promise<{ ok: boolean; error?: string }> {
  const v = validateRsvp(entry); // anonymous write — trimmed, bounded, guests an integer in range
  if (!v.ok) return v;
  if (!isDbEnabled()) return { ok: false, error: "백엔드가 아직 설정되지 않았어요" };
  const { name, response, guests, message } = v.value;
  // 정원(capacity): a new/raised 참석 can't push the headcount over the cap. An existing attendee
  // editing their own entry is measured net of their old count, so they're never locked out of it.
  // ponytail: naive read-then-insert — a tiny race between simultaneous submits could overfill by a
  // seat or two; fine for a social 정원. Add a DB constraint if exact capacity ever matters.
  const { data: inv } = await getServiceClient().from("invitations").select("data").eq("slug", slug).maybeSingle();
  const published = inv?.data as Invitation | undefined;
  if (published && isClosed(published)) return { ok: false, error: "마감된 초대장이에요" };
  if (!(await mayEnter(slug))) return { ok: false, error: "비밀번호를 다시 넣어야 해요. 새로고침해 주세요." };
  if (response === "참석") {
    const capacity = published?.capacity;
    if (typeof capacity === "number" && capacity > 0) {
      const others = (await latestRsvpPerGuest(slug))
        .filter((r) => r.name !== name && r.response === "참석")
        .reduce((n, r) => n + r.guests, 0);
      if (others + Math.max(1, guests) > capacity) {
        return { ok: false, error: `정원(${capacity}명)이 가득 찼어요.` };
      }
    }
  }
  // Store the trimmed name — the same value the dedupe (latest answer per name) and capacity math use.
  const { error } = await getServiceClient().from("rsvps").insert({ invitation_slug: slug, name, response, guests, message });
  return error ? writeFailed("rsvp insert", error) : { ok: true };
}

/** Fetch an invitation's RSVP rows (call only after an ownership check).
 * Deduped to one row per guest at their latest response, matching the public roster
 * (listAttendees): a resubmit or a changed answer updates the guest in place rather than
 * adding a row, so the dashboard's counts/headcount reflect distinct guests, not raw rows. */
async function fetchRsvpRows(slug: string): Promise<{ ok: true; rows: RsvpRow[] } | { ok: false; error: string }> {
  const { data, error } = await getServiceClient()
    .from("rsvps")
    .select("id, name, response, guests, message, created_at")
    .eq("invitation_slug", slug)
    .order("created_at", { ascending: false });
  if (error) return { ok: false, error: error.message };
  // Rows are newest-first, so the first one seen per name is that guest's latest answer.
  // Blank-name rows (shouldn't happen — the form requires a name) are never collapsed together.
  const seen = new Set<string>();
  const rows: RsvpRow[] = [];
  for (const r of data ?? []) {
    const key = (r.name ?? "").trim();
    if (key && seen.has(key)) continue;
    if (key) seen.add(key);
    rows.push({ id: r.id, name: r.name, response: r.response, guests: r.guests, message: r.message, createdAt: r.created_at });
  }
  return { ok: true, rows };
}

/** RSVP list via the editToken — only for invitations published without an account. */
export async function listRsvps(slug: string, editToken: string): Promise<{ ok: true; rows: RsvpRow[] } | { ok: false; error: string }> {
  if (!isDbEnabled()) return { ok: false, error: "백엔드가 아직 설정되지 않았어요" };
  const { data: inv } = await getServiceClient().from("invitations").select("edit_token, owner_id").eq("slug", slug).maybeSingle();
  if (!inv) return { ok: false, error: "초대장을 찾을 수 없어요" };
  if (!canManage(inv, undefined, editToken)) return { ok: false, error: "권한이 없어요" };
  return fetchRsvpRows(slug);
}

/** Owner-only RSVP list via the signed-in account (works on any device, no local token needed). */
export async function listRsvpsByOwner(slug: string, ownerId: string): Promise<{ ok: true; rows: RsvpRow[] } | { ok: false; error: string }> {
  if (!isDbEnabled()) return { ok: false, error: "백엔드가 아직 설정되지 않았어요" };
  const { data: inv } = await getServiceClient().from("invitations").select("owner_id").eq("slug", slug).maybeSingle();
  if (!inv) return { ok: false, error: "초대장을 찾을 수 없어요" };
  if (inv.owner_id !== ownerId) return { ok: false, error: "권한이 없어요" };
  return fetchRsvpRows(slug);
}
