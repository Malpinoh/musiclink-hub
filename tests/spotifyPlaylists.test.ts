import { describe, test, expect } from "bun:test";
import { addAlbumToSelectedPlaylist, listOwnedPlaylists, shouldAddSelectedPlaylist, consumePlaylistSelection, SpotifyError } from "../supabase/functions/_shared/spotifyPlaylists";
const json = (data: unknown, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers });
const track = (i: number) => ({ uri: `spotify:track:${i}` });
describe("fan-selected playlists", () => {
  test("lists beyond the first 50 and excludes followed playlists owned by others", async () => {
    const calls: string[] = [];
    const fetcher = (async (url: string) => { calls.push(url); return json(url.includes("offset") ? { items: [{ id: "last", name: "Last", owner: { id: "fan" } }], next: null } : { items: Array.from({ length: 50 }, (_, i) => ({ id: `${i}`, owner: { id: "other" } })), next: "https://api.spotify.com/v1/me/playlists?offset=50" }); }) as typeof fetch;
    expect(await listOwnedPlaylists("server-token", "fan", fetcher)).toEqual([{ id: "last", name: "Last", image: null, tracks: 0, owner: "fan" }]);
    expect(calls.length).toBe(2);
  });
  test("rate limits are surfaced with Spotify's retry interval", async () => {
    try { await listOwnedPlaylists("server-token", "fan", (async () => json({}, 429, { "Retry-After": "3600" })) as typeof fetch); throw new Error("expected rejection"); }
    catch (e) { expect(e).toBeInstanceOf(SpotifyError); expect((e as SpotifyError).retryAfter).toBe(3600); }
  });
  test("no selection, unreleased and future campaigns never add; campaign playlist is ignored", () => {
    expect(shouldAddSelectedPlaylist({}, { is_released: true })).toBe(false);
    expect(shouldAddSelectedPlaylist({ selected_playlist_id: "fan" }, { is_released: false })).toBe(false);
    expect(shouldAddSelectedPlaylist({ selected_playlist_id: "fan" }, { is_released: true, release_date: "2099-01-01" })).toBe(false);
    expect(shouldAddSelectedPlaylist({ selected_playlist_id: "fan", playlist_added: true }, { is_released: true })).toBe(false);
    expect(shouldAddSelectedPlaylist({ selected_playlist_id: "fan" }, { is_released: true })).toBe(true);
  });
  test("paginates albums and existing items, chunks <=100 and reconciles partial success on retry", async () => {
    const present = new Set(["spotify:track:0"]); const batches: number[] = []; let fail = true;
    const fetcher = (async (url: string, init?: RequestInit) => {
      if (init?.method === "POST") {
        const uris = JSON.parse(init.body as string).uris; batches.push(uris.length);
        for (const uri of uris) present.add(uri);
        if (fail) { fail = false; throw new Error("Lost response after Spotify applied the batch"); }
        return json({ snapshot_id: "ok" });
      }
      if (url.includes("albums")) return json({ items: Array.from({ length: url.includes("offset") ? 155 : 50 }, (_, i) => track(i + (url.includes("offset") ? 50 : 0))), next: url.includes("offset") ? null : "https://api.spotify.com/v1/albums/album/tracks?offset=50" });
      if (url.includes("/items")) return json({ items: [...present].map(uri => ({ item: { uri } })), next: null });
      return json({ owner: { id: "fan" } });
    }) as typeof fetch;
    await expect(addAlbumToSelectedPlaylist("server-token", "own", "album", "fan", fetcher)).rejects.toThrow("Lost response");
    await addAlbumToSelectedPlaylist("server-token", "own", "album", "fan", fetcher);
    expect(batches).toEqual([100, 100, 4]); expect(present.size).toBe(205);
    await addAlbumToSelectedPlaylist("server-token", "own", "album", "fan", fetcher);
    expect(batches.length).toBe(3);
  });
  test("refuses another account's playlist before adding any tracks", async () => {
    let calls = 0;
    await expect(addAlbumToSelectedPlaylist("token", "other", "album", "fan", (async () => { calls++; return json({ owner: { id: "someoneElse" } }); }) as typeof fetch)).rejects.toThrow("no longer belongs");
    expect(calls).toBe(1);
  });
  test("does not report success when Spotify fails to confirm snapshot", async () => {
    const fetcher = (async (url: string, init?: RequestInit) => json(init?.method === "POST" ? {} : url.includes("albums") ? { items: [track(1)], next: null } : url.includes("/items") ? { items: [], next: null } : { owner: { id: "fan" } })) as typeof fetch;
    await expect(addAlbumToSelectedPlaylist("token", "own", "album", "fan", fetcher)).rejects.toThrow("did not confirm");
  });
  test("atomic consumption binds exact fan action and campaign, rejecting replay and expired tokens", async () => {
    const row: any = { id: "actionA", pre_save_id: "campaignA", playlist_selection_token_hash: "hash", playlist_selection_expires_at: "2099-01-01" };
    const db = { from: () => { let update: any; const predicates: Array<() => boolean> = []; const q: any = { update: (value: any) => { update = value; return q; }, eq: (key: string, value: any) => { predicates.push(() => row[key] === value); return q; }, gt: (key: string, value: string) => { predicates.push(() => row[key] > value); return q; }, select: () => q, maybeSingle: async () => { if (!predicates.every(p => p())) return { data: null, error: null }; Object.assign(row, update); return { data: { id: row.id }, error: null }; } }; return q; } };
    expect((await consumePlaylistSelection(db, "actionB", "campaignA", "hash", "playlistB")).data).toBeNull();
    expect((await consumePlaylistSelection(db, "actionA", "campaignB", "hash", "playlistB")).data).toBeNull();
    expect((await consumePlaylistSelection(db, "actionA", "campaignA", "hash", "playlistA")).data).not.toBeNull();
    expect((await consumePlaylistSelection(db, "actionA", "campaignA", "hash", "playlistB")).data).toBeNull();
    expect(row.selected_playlist_id).toBe("playlistA");
    row.playlist_selection_token_hash = "new"; row.playlist_selection_expires_at = "2000-01-01";
    expect((await consumePlaylistSelection(db, "actionA", "campaignA", "new", "playlistB")).data).toBeNull();
  });
});
