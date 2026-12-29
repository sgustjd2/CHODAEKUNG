-- "하객 사진": a private bucket for the photos guests send from an invitation.
-- No policies on purpose: only the server (service role) can read, write or delete; creators get
-- short-lived signed links. Run once in the SQL editor.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('guest-photos', 'guest-photos', false, 3145728, array['image/jpeg'])
on conflict (id) do nothing;
