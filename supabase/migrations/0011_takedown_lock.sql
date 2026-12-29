-- CHODAE KUNG — an admin takedown has to stick. "공개중지" only set visibility = 'draft', so the owner's next
-- publish opened the link again.
--
-- The block list is its own table: it outlives a delete-and-republish of the same link, and owners have no
-- policy on it (they may update and delete their own invitation rows, see 0002, so a column there wouldn't hold).

create table if not exists public.blocked_invitations (
  slug text primary key,
  created_at timestamptz not null default now()
);

alter table public.blocked_invitations enable row level security;
-- No policies on purpose: the server's service role bypasses RLS; anon/authenticated keys get nothing.
grant select, insert, update, delete on public.blocked_invitations to service_role; -- new tables may not get it by default

-- Whatever writes the row (the app, or the owner's own key against the REST API), a blocked link stays a draft.
create or replace function public.keep_blocked_invitation_draft()
returns trigger
language plpgsql
security definer -- the writer can't read the block list itself
set search_path = public
as $$
begin
  if exists (select 1 from public.blocked_invitations where slug = new.slug) then
    new.visibility := 'draft';
  end if;
  return new;
end;
$$;

drop trigger if exists keep_blocked_invitation_draft on public.invitations;
create trigger keep_blocked_invitation_draft
  before insert or update of slug, visibility on public.invitations
  for each row execute function public.keep_blocked_invitation_draft();
