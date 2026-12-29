/**
 * "하객 사진" — photos guests send from the published page, for the creator alone. Server-only: the bucket
 * is private and has no policies, so nothing but these functions (service role) can reach it.
 */
import { getServiceClient, isDbEnabled } from "@/lib/db/client";
import { isClosed } from "./closing";
import { canManage } from "./validate";
import { mayEnter } from "./lock";
import type { Invitation } from "./types";

const BUCKET = "guest-photos";
/** A re-encoded 2048px JPEG is well under this; also under the host's request limit. */
export const GUEST_PHOTO_MAX_BYTES = 3 * 1024 * 1024;
/** Per invitation. ponytail: counted by listing, so simultaneous sends can overshoot by a few. */
const LIMIT = 100;
const SLUG = /^[a-z0-9-]{1,80}$/;

export type GuestPhoto = { name: string; url: string };
type Who = { ownerId?: string; editToken?: string };

const bucket = () => getServiceClient().storage.from(BUCKET);
const names = async (slug: string) => {
  const { data, error } = await bucket().list(slug, { limit: 1000, sortBy: { column: "created_at", order: "desc" } });
  if (error) throw new Error(error.message);
  return (data ?? []).filter((o) => o.id).map((o) => o.name);
};
const row = async (slug: string) => {
  const { data } = await getServiceClient().from("invitations").select("visibility, data, owner_id, edit_token").eq("slug", slug).maybeSingle();
  return data;
};
const asksForPhotos = (data: unknown) => !!(data as Invitation)?.sections?.some((s) => s.type === "guestPhotos");

type Sent = { ok: true } | { ok: false; status: number; error: string };
const refuse = (status: number, error: string): Sent => ({ ok: false, status, error });

type Row = { visibility: string; owner_id: string | null; data: unknown } | null;

/** The rules of the one anonymous write: a small JPEG, for a live invitation that asks for photos and has an
 * account behind it (somebody to ask about, and to clear out, what arrives). Null = take it. */
export function photoRefusal(inv: Row, size: number, head: Uint8Array, now = Date.now()): [number, string] | null {
  if (size > GUEST_PHOTO_MAX_BYTES) return [413, "사진이 너무 커요"];
  if (head[0] !== 0xff || head[1] !== 0xd8 || head[2] !== 0xff) return [415, "JPG 사진만 보낼 수 있어요"];
  const live = inv && inv.owner_id && (inv.visibility === "published" || inv.visibility === "unlisted");
  if (!live || !asksForPhotos(inv.data) || isClosed(inv.data as Invitation, now)) return [403, "지금은 사진을 받지 않는 초대장이에요"];
  return null;
}

/** Public, anonymous write: photoRefusal's rules, and only so many per invitation. */
export async function addGuestPhoto(slug: string, file: Blob): Promise<Sent> {
  if (!isDbEnabled()) return refuse(503, "아직 사진을 받을 수 없어요");
  const head = new Uint8Array(await file.slice(0, 3).arrayBuffer());
  const no = photoRefusal(SLUG.test(slug) ? await row(slug) : null, file.size, head);
  if (no) return refuse(...no);
  if (!(await mayEnter(slug))) return refuse(403, "비밀번호를 다시 넣어야 해요. 새로고침해 주세요.");
  try {
    if ((await names(slug)).length >= LIMIT) return refuse(409, `사진함이 가득 찼어요 (최대 ${LIMIT}장)`);
    const path = `${slug}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    // as bytes: handed a Blob, the SDK stores whatever type the sender put on it instead of this one
    const { error } = await bucket().upload(path, await file.arrayBuffer(), { contentType: "image/jpeg", upsert: false });
    if (error) throw new Error(error.message);
  } catch (e) {
    console.error("[chodaekung] guest photo upload failed:", (e as Error).message);
    return refuse(500, "일시적인 문제로 보내지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  return { ok: true };
}

/** The creator's view: newest first, as links that expire in an hour. `asks` = the page still collects. */
export async function listGuestPhotos(slug: string, who: Who): Promise<{ ok: true; asks: boolean; photos: GuestPhoto[] } | { ok: false; error: string }> {
  if (!isDbEnabled() || !SLUG.test(slug)) return { ok: false, error: "사진을 볼 수 없어요" };
  const inv = await row(slug);
  if (!inv || !canManage(inv, who.ownerId, who.editToken)) return { ok: false, error: "권한이 없어요" };
  const asks = asksForPhotos(inv.data);
  try {
    const files = await names(slug);
    if (!files.length) return { ok: true, asks, photos: [] };
    const { data, error } = await bucket().createSignedUrls(files.map((n) => `${slug}/${n}`), 3600, { download: true });
    if (error) throw new Error(error.message);
    return { ok: true, asks, photos: (data ?? []).flatMap((s, i) => (s.signedUrl ? [{ name: files[i], url: s.signedUrl }] : [])) };
  } catch (e) {
    console.error("[chodaekung] guest photo list failed:", (e as Error).message);
    return { ok: false, error: "사진을 불러오지 못했어요" };
  }
}

export async function deleteGuestPhoto(slug: string, name: string, who: Who): Promise<{ ok: boolean; error?: string }> {
  if (!isDbEnabled() || !SLUG.test(slug) || !/^[a-z0-9-]+\.jpg$/.test(name)) return { ok: false, error: "지울 수 없어요" };
  const inv = await row(slug);
  if (!inv || !canManage(inv, who.ownerId, who.editToken)) return { ok: false, error: "권한이 없어요" };
  const { error } = await bucket().remove([`${slug}/${name}`]);
  return error ? { ok: false, error: "지우지 못했어요" } : { ok: true };
}

/** With the invitation gone, its guests' photos go too. Best effort: a failure here is logged, not fatal. */
export async function removeGuestPhotos(slug: string): Promise<void> {
  if (!isDbEnabled() || !SLUG.test(slug)) return;
  try {
    const files = await names(slug);
    if (!files.length) return;
    const { error } = await bucket().remove(files.map((n) => `${slug}/${n}`));
    if (error) throw new Error(error.message);
  } catch (e) {
    console.error(`[chodaekung] guest photos of ${slug} were not removed:`, (e as Error).message);
  }
}
