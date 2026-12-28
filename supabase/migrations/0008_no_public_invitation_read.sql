-- CHODAE KUNG — stop the public (anon) key from reading `invitations` directly.
-- RLS limits rows, not columns, so "public read live invitations" also handed out edit_token and
-- owner_id of every published/link-only invitation, and let link-only ones be listed. The app reads
-- invitations only on the server (service role), so nothing needs this policy.
-- Side effect: the direct anon inserts in 0001 (rsvps) and 0005 (guestbook) check this table and now
-- match nothing — the app writes those through the server, so only direct REST calls are affected.

drop policy if exists "public read live invitations" on public.invitations;
