import { addGuestPhoto, GUEST_PHOTO_MAX_BYTES } from "@/lib/invitation/guest-photos";

/** A route rather than a server action: actions cap the body at 1MB. */
export async function POST(req: Request) {
  const fail = (status: number, error: string) => Response.json({ ok: false, error }, { status });
  // turn an oversized body away before reading it
  if (Number(req.headers.get("content-length")) > GUEST_PHOTO_MAX_BYTES + 10_000) return fail(413, "사진이 너무 커요");
  const form = await req.formData().catch(() => null);
  const slug = form?.get("slug");
  const photo = form?.get("photo");
  if (typeof slug !== "string" || !(photo instanceof Blob)) return fail(400, "사진이 없어요");
  const res = await addGuestPhoto(slug, photo);
  return Response.json(res, { status: res.ok ? 200 : res.status });
}
