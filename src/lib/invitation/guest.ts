/** A per-guest link carries the name after `#`: the browser never sends that part to the server, so names
 * don't end up in logs or the database. */
export function withGuest(url: string, name: string): string {
  const n = name.trim().slice(0, 20);
  return n ? `${url}#to=${encodeURIComponent(n)}` : url;
}

export function guestName(hash: string): string {
  return new URLSearchParams(hash.replace(/^#/, "")).get("to")?.trim().slice(0, 20) ?? "";
}
