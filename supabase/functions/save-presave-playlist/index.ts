import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function refreshToken(refreshToken: string) {
  const clientId = Deno.env.get("SPOTIFY_CLIENT_ID");
  const clientSecret = Deno.env.get("SPOTIFY_CLIENT_SECRET");
  if (!clientId || !clientSecret) return null;
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
    },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refreshToken }),
  });
  if (!response.ok) return null;
  const data = await response.json();
  return { accessToken: data.access_token as string, expiresAt: new Date(Date.now() + data.expires_in * 1000).toISOString() };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return new Response(JSON.stringify({ success: false, error: "Method not allowed" }), { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    const { preSaveId, playlistId, selectionToken } = await req.json();
    if (typeof preSaveId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(preSaveId) ||
        typeof playlistId !== "string" || !/^[A-Za-z0-9]{10,64}$/.test(playlistId) ||
        typeof selectionToken !== "string" || !/^[0-9a-f-]{36}$/i.test(selectionToken)) {
      return new Response(JSON.stringify({ success: false, error: "Invalid pre-save or playlist selection" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const tokenDigest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(selectionToken));
    const selectionTokenHash = Array.from(new Uint8Array(tokenDigest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: actions, error: actionError } = await supabase
      .from("pre_save_actions")
      .select("id, spotify_user_id, spotify_access_token, spotify_refresh_token, token_expires_at")
      .eq("pre_save_id", preSaveId)
      .eq("playlist_selection_token_hash", selectionTokenHash)
      .not("spotify_user_id", "is", null)
      .not("spotify_refresh_token", "is", null)
      .limit(1);
    if (actionError || !actions?.length) throw new Error("This playlist selection link has expired. Please pre-save again.");

    const action = actions[0];
    let token = action.spotify_access_token as string;
    if (!action.token_expires_at || new Date(action.token_expires_at) <= new Date()) {
      const refreshed = await refreshToken(action.spotify_refresh_token as string);
      if (!refreshed) throw new Error("Spotify authorization expired. Please pre-save again.");
      token = refreshed.accessToken;
      await supabase.from("pre_save_actions").update({ spotify_access_token: token, token_expires_at: refreshed.expiresAt }).eq("id", action.id);
    }

    // Verify that the selected playlist is visible to the same Spotify account.
    let offset = 0;
    let ownedOrFollowed = false;
    while (offset <= 100000) {
      const response = await fetch(`https://api.spotify.com/v1/me/playlists?limit=50&offset=${offset}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) throw new Error("Spotify could not verify that playlist. Please choose another playlist.");
      const page = await response.json();
      if ((page.items ?? []).some((item: { id: string }) => item.id === playlistId)) { ownedOrFollowed = true; break; }
      if (!page.next || !(page.items ?? []).length) break;
      offset += page.items.length;
    }
    if (!ownedOrFollowed) throw new Error("That playlist is not available in the Spotify account you connected.");

    const { error: updateError } = await supabase.from("pre_save_actions")
      .update({ selected_playlist_id: playlistId, playlist_added: false, playlist_selection_token_hash: null, last_error: null })
      .eq("id", action.id);
    if (updateError) throw new Error("Your playlist choice could not be saved. Please try again.");

    return new Response(JSON.stringify({ success: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save playlist selection";
    return new Response(JSON.stringify({ success: false, error: message }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
