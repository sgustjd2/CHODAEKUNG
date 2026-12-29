-- invite-photos is a public bucket, so its photo links work without any select policy. The one 0004
-- added only let the public key LIST every upload, photos of link-only invitations included.
drop policy if exists "public read invite-photos" on storage.objects;
