-- CHODAE KUNG — optional password on a published invitation.
-- The hash lives in its own column, never inside `data` (which is sent to the browser). Only the server
-- (service role) checks it; see src/lib/invitation/lock.ts.

alter table public.invitations add column if not exists lock_hash text;
alter table public.invitations add column if not exists lock_tries int not null default 0;
alter table public.invitations add column if not exists lock_window timestamptz not null default now();

-- One guess, taken before the password is looked at so a burst can't outrun the count: 30 per 10 minutes.
-- A right one is handed back (p_by = -1), so guests opening the link don't use each other's up.
create or replace function public.take_unlock_try(p_slug text, p_by int default 1)
returns boolean
language sql
set search_path = public
as $$
  update public.invitations set
    lock_tries  = case when lock_window > now() - interval '10 minutes' then greatest(lock_tries + p_by, 0) else greatest(p_by, 0) end,
    lock_window = case when lock_window > now() - interval '10 minutes' then lock_window else now() end
  where slug = p_slug
  returning lock_tries <= 30;
$$;

revoke execute on function public.take_unlock_try(text, int) from public, anon, authenticated;
grant execute on function public.take_unlock_try(text, int) to service_role;
