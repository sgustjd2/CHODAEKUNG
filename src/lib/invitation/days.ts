const DAY = 86_400_000;

/** Which day today is when counting from `since` (YYYY-MM-DD) as day 1, on Korea's calendar.
 * Null for a blank, malformed or future date. */
export function daysSince(since: string | undefined, now = Date.now()): number | null {
  if (!since || !/^\d{4}-\d{2}-\d{2}$/.test(since)) return null;
  const n = Math.floor((now + 9 * 3_600_000) / DAY) - Math.floor(Date.parse(`${since}T00:00:00Z`) / DAY) + 1;
  return n >= 1 ? n : null;
}
