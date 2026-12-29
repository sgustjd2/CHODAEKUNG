/** The 11-character id of a YouTube link (watch, youtu.be, shorts, live, embed); null for anything else.
 * Only the id is ever put into the embed URL, so no other address can end up in the iframe. */
export function youtubeId(url: string): { id: string; vertical: boolean } | null {
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(www|m)\./, "");
  const [first, second] = u.pathname.split("/").filter(Boolean);
  let id: string | null | undefined;
  if (host === "youtu.be") id = first;
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = first === "watch" ? u.searchParams.get("v") : ["shorts", "embed", "live"].includes(first) ? second : null;
  }
  return id && /^[\w-]{11}$/.test(id) ? { id, vertical: first === "shorts" } : null;
}
