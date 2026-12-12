// Shared server-only Spotify calls. Never return account credentials to clients.
export class SpotifyError extends Error {
  constructor(public status: number, public retryAfter = 0) {
    super(status === 429 ? "Spotify is busy. Please retry after a short wait." : "Spotify could not complete this request. Please retry or reconnect Spotify.");
  }
}
export async function spotifyRequest(url: string, token: string, init: RequestInit = {}, fetcher: typeof fetch = fetch): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  const res = await fetcher(url, { ...init, headers, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new SpotifyError(res.status, Number(res.headers.get("Retry-After")) || 0);
  return res;
}
export async function spotifyPages(url: string, token: string, fetcher: typeof fetch = fetch): Promise<any[]> {
  const items: any[] = [];
  const visited = new Set<string>();
  const deadline = Date.now() + 90 * 1000;
  while (url) {
    if (Date.now() > deadline) throw new Error("Spotify listing took too long. Please retry.");
    if (new URL(url).origin !== "https://api.spotify.com" || visited.has(url)) throw new Error("Invalid Spotify pagination response.");
    visited.add(url);
    const page = await (await spotifyRequest(url, token, {}, fetcher)).json();
    if (!Array.isArray(page.items)) throw new Error("Invalid Spotify response.");
    items.push(...page.items);
    url = page.next || "";
  }
  return items;
}
export async function listOwnedPlaylists(token: string, userId: string, fetcher: typeof fetch = fetch) {
  const items = await spotifyPages("https://api.spotify.com/v1/me/playlists?limit=50", token, fetcher);
  return items.filter(p => p?.id && p.owner?.id === userId).map(p => ({
    id: p.id, name: p.name || "Untitled playlist", image: p.images?.[0]?.url ?? null,
    tracks: p.items?.total ?? p.tracks?.total ?? 0, owner: p.owner?.display_name ?? userId,
  }));
}
export async function hashSelectionToken(token: string) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)))).map(b => b.toString(16).padStart(2, "0")).join("");
}
export async function addAlbumToSelectedPlaylist(token: string, playlistId: string, albumId: string, userId: string, fetcher: typeof fetch = fetch) {
  const playlist = await (await spotifyRequest(`https://api.spotify.com/v1/playlists/${playlistId}`, token, {}, fetcher)).json();
  if (playlist.owner?.id !== userId) throw new Error("Selected playlist no longer belongs to the connected account.");
  const tracks = await spotifyPages(`https://api.spotify.com/v1/albums/${albumId}/tracks?limit=50`, token, fetcher);
  const uris = [...new Set<string>(tracks.map(t => t.uri).filter(u => typeof u === "string" && u.startsWith("spotify:track:")))];
  if (!uris.length) throw new Error("Release tracks are not available yet.");
  // Reconcile against Spotify before each run, including after an ambiguous POST
  // result or a database write failure. Never blindly retry a playlist POST.
  const existing = await spotifyPages(`https://api.spotify.com/v1/playlists/${playlistId}/items?limit=50`, token, fetcher);
  const present = new Set(existing.map(i => (i.item ?? i.track)?.uri));
  const missing = uris.filter(u => !present.has(u));
  for (let i = 0; i < missing.length; i += 100) {
    const result = await (await spotifyRequest(`https://api.spotify.com/v1/playlists/${playlistId}/items`, token, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uris: missing.slice(i, i + 100) }),
    }, fetcher)).json();
    if (!result.snapshot_id) throw new Error("Spotify did not confirm the playlist update. Retry will check the playlist first.");
  }
}
export async function refreshSpotifyCredentials(refreshToken: string, clientId: string, clientSecret: string) {
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST", signal: AbortSignal.timeout(15000),
    headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}` },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refreshToken }),
  });
  if (!res.ok) throw new SpotifyError(res.status, Number(res.headers.get("Retry-After")) || 0);
  const data = await res.json();
  if (!data.access_token) throw new Error("Spotify authorization expired. Please reconnect Spotify.");
  return { spotify_access_token: data.access_token, spotify_refresh_token: data.refresh_token || refreshToken, token_expires_at: new Date(Date.now() + data.expires_in * 1000).toISOString() };
}

export function shouldAddSelectedPlaylist(action: { selected_playlist_id?: string | null; playlist_added?: boolean }, campaign: { is_released: boolean; release_date?: string | null }, now = Date.now()) {
  return campaign.is_released && (!campaign.release_date || (Number.isFinite(Date.parse(campaign.release_date)) && Date.parse(campaign.release_date) <= now)) && !!action.selected_playlist_id && !action.playlist_added;
}

export async function consumePlaylistSelection(db: any, actionId: string, preSaveId: string, hash: string, playlistId: string) {
  return await db.from("pre_save_actions").update({ selected_playlist_id: playlistId, playlist_added: false, playlist_selection_token_hash: null, playlist_selection_expires_at: null, last_error: null })
    .eq("id", actionId).eq("pre_save_id", preSaveId).eq("playlist_selection_token_hash", hash).gt("playlist_selection_expires_at", new Date().toISOString()).select("id").maybeSingle();
}
