import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { corsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { z } from "npm:zod@3";
import { consumePlaylistSelection, hashSelectionToken, listOwnedPlaylists, refreshSpotifyCredentials, SpotifyError } from "../_shared/spotifyPlaylists.ts";

const schema = z.object({ preSaveId: z.string().uuid(), selectionToken: z.string().uuid(), operation: z.enum(["list", "select"]).default("select"), playlistId: z.string().regex(/^[A-Za-z0-9]{10,64}$/).optional() });
serve(async req => {
  const reply = (body: object, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ success: false, error: "Method not allowed" }, 405);
  try {
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success || (parsed.data.operation === "select" && !parsed.data.playlistId)) return reply({ success: false, error: "Invalid playlist selection." }, 400);
    const { preSaveId, selectionToken, operation, playlistId } = parsed.data;
    const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), clientId = Deno.env.get("SPOTIFY_CLIENT_ID"), clientSecret = Deno.env.get("SPOTIFY_CLIENT_SECRET");
    if (!url || !key || !clientId || !clientSecret) return reply({ success: false, error: "Spotify playlist selection is not configured. Please contact the artist." }, 503);
    const db = createClient(url, key);
    const hash = await hashSelectionToken(selectionToken);
    const { data: action, error } = await db.from("pre_save_actions").select("id,spotify_user_id,spotify_access_token,spotify_refresh_token,token_expires_at").eq("pre_save_id", preSaveId).eq("playlist_selection_token_hash", hash).gt("playlist_selection_expires_at", new Date().toISOString()).maybeSingle();
    if (error) { console.error("playlist_action_read", { code: error.code }); return reply({ success: false, error: "Playlist selection is temporarily unavailable. Please retry." }, 503); }
    if (!action?.spotify_user_id) return reply({ success: false, error: "This playlist selection has expired or was already used. Please return to the campaign and reconnect Spotify." }, 410);
    let token = action.spotify_access_token;
    if (!token || !action.token_expires_at || new Date(action.token_expires_at).getTime() <= Date.now()) {
      if (!action.spotify_refresh_token) return reply({ success: false, error: "Please reconnect Spotify to choose your playlist." }, 410);
      const credentials = await refreshSpotifyCredentials(action.spotify_refresh_token, clientId, clientSecret);
      const { error: refreshError } = await db.from("pre_save_actions").update(credentials).eq("id", action.id);
      if (refreshError) throw new Error("Credential storage failed");
      token = credentials.spotify_access_token;
    }
    const playlists = await listOwnedPlaylists(token, action.spotify_user_id);
    if (operation === "list") return reply({ success: true, playlists });
    if (!playlists.some(p => p.id === playlistId)) return reply({ success: false, error: "Choose a playlist owned by the Spotify account you connected." }, 400);
    // Compare-and-set consumes the exact action's token atomically. A concurrent
    // request or replay cannot change this fan's selection (or another fan's).
    const { data: saved, error: saveError } = await consumePlaylistSelection(db, action.id, preSaveId, hash, playlistId!);
    if (saveError) { console.error("playlist_selection_write", { code: saveError.code }); return reply({ success: false, error: "Your choice could not be saved. Please retry." }, 503); }
    if (!saved) return reply({ success: false, error: "This playlist selection was already used or expired. Reconnect Spotify if you need to change it." }, 410);
    return reply({ success: true });
  } catch (error) {
    console.error("playlist_selection_failed", { status: error instanceof SpotifyError ? error.status : null });
    return reply({ success: false, error: error instanceof SpotifyError ? error.message : "Spotify playlist selection is temporarily unavailable. Please retry.", retryAfter: error instanceof SpotifyError ? error.retryAfter : 0 }, error instanceof SpotifyError && error.status === 429 ? 429 : 503);
  }
});
