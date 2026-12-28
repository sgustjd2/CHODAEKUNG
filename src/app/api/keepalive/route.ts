import { getServiceClient, isDbEnabled } from "@/lib/db/client";

/**
 * Supabase pauses a Free project after 7 days of low database activity; on 2026-12-28 that had taken
 * signup, login and every published invitation down. Vercel Cron (vercel.json) calls this 3× a day.
 * Public on purpose (no CRON_SECRET to configure): it reads one row and returns none of it.
 * ponytail: keeps it awake, no guarantee — Supabase doesn't publish the threshold; a paid plan never pauses.
 */
export async function GET() {
  if (!isDbEnabled()) return Response.json({ ok: false }, { status: 503 });
  const { error } = await getServiceClient().from("invitations").select("slug").limit(1);
  if (error) console.error("keepalive failed:", error.message);
  return Response.json({ ok: !error }, { status: error ? 500 : 200 });
}
