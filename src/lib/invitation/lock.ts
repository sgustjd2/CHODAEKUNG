/**
 * The optional password on a published invitation. Server-only. The hash stays in `invitations.lock_hash`;
 * a guest who got it right holds a cookie signed for that exact hash, so changing the password shuts
 * everyone out again.
 */
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getServiceClient, isDbEnabled } from "@/lib/db/client";
import { cleanPassword } from "./validate";

const MAX_AGE = 60 * 60 * 24 * 60; // two months: invitations are reopened until the day

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
const derive = (password: string, salt: string) => scryptSync(cleanPassword(password), salt, 32).toString("base64url");

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("base64url");
  return `${salt}.${derive(password, salt)}`;
}
export function passwordMatches(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(".");
  return same(derive(password, salt), hash ?? "");
}
/** What the guest's cookie holds. */
export const lockToken = (slug: string, stored: string, secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "") =>
  createHmac("sha256", secret).update(`${slug}:${stored}`).digest("base64url");

const cookieName = (slug: string) => `unlock_${slug}`;

/** The invitation's password hash, or null when it has none. */
export async function lockOf(slug: string): Promise<string | null> {
  if (!isDbEnabled()) return null;
  const { data, error } = await getServiceClient().from("invitations").select("lock_hash").eq("slug", slug).maybeSingle();
  if (error) throw new Error(`invitation lock read failed: ${error.message}`); // a blip must not open the door
  return data?.lock_hash ?? null;
}

/** No password, or this visitor already gave the current one. */
export async function isUnlocked(slug: string, stored: string | null): Promise<boolean> {
  return !stored || same((await cookies()).get(cookieName(slug))?.value ?? "", lockToken(slug, stored));
}

/** May this visitor read or write anything of the invitation's? */
export const mayEnter = async (slug: string) => isUnlocked(slug, await lockOf(slug));

/** A guest's try. On success the visitor gets the cookie (call from a server action). */
export async function unlock(slug: string, password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const stored = await lockOf(slug);
  if (!stored) return { ok: true };
  const take = (by: number) => getServiceClient().rpc("take_unlock_try", { p_slug: slug, p_by: by });
  const { data: allowed, error } = await take(1);
  if (error) return { ok: false, error: "일시적인 문제로 확인하지 못했어요. 잠시 후 다시 시도해 주세요." };
  if (!allowed) return { ok: false, error: "여러 번 틀려서 잠시 잠겼어요. 10분 뒤에 다시 시도해 주세요." };
  if (!passwordMatches(password, stored)) return { ok: false, error: "비밀번호가 맞지 않아요" };
  await take(-1);
  (await cookies()).set(cookieName(slug), lockToken(slug, stored), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/", // the guest-photo upload route needs it too
    maxAge: MAX_AGE,
  });
  return { ok: true };
}
