import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

import { corsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { hashSelectionToken, listOwnedPlaylists } from "../_shared/spotifyPlaylists.ts";
interface GeoData {
  country: string | null;
  city: string | null;
  ip: string | null;
}

async function getGeoFromIP(ip: string): Promise<GeoData> {
  try {
    if (ip === "127.0.0.1" || ip === "::1" || ip.startsWith("192.168.") || ip.startsWith("10.") || ip.startsWith("172.") || ip === "unknown") {
      return { country: null, city: null, ip };
    }
    const response = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,city`);
    if (!response.ok) return { country: null, city: null, ip };
    const data = await response.json();
    if (data.status === "success") return { country: data.country || null, city: data.city || null, ip };
    return { country: null, city: null, ip };
  } catch {
    return { country: null, city: null, ip };
  }
}

function getClientIP(req: Request): string {
  const cf = req.headers.get("cf-connecting-ip"); if (cf) return cf;
  const xr = req.headers.get("x-real-ip"); if (xr) return xr;
  const xf = req.headers.get("x-forwarded-for"); if (xf) return xf.split(",")[0].trim();
  return "unknown";
}

async function logFailure(
  step: string,
  message: string,
  context: Record<string, unknown>,
  preSaveId?: string | null,
  fanId?: string | null,
) {
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    await supabase.from("api_logs").insert({
      category: "spotify_oauth",
      step,
      level: "error",
      message: message.slice(0, 2000),
      pre_save_id: preSaveId ?? null,
      fan_id: fanId ?? null,
      context,
    });
  } catch (e) {
    console.error("api_logs insert failed:", e);
  }
}


serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ success: false, error: "Method not allowed" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  try {
    const body = await req.json();
    const {
      code,
      preSaveId,
      action,
      fanId,
      fanName,
      fanEmail,
      redirectUri,
    } = body;

    if (typeof code !== "string" || !code || typeof preSaveId !== "string" || typeof redirectUri !== "string" || (fanName != null && typeof fanName !== "string") || (fanEmail != null && typeof fanEmail !== "string")) {
      await logFailure("missing_callback_params", "Missing code/preSaveId/redirectUri", {
        hasCode: !!code, hasPreSaveId: !!preSaveId, hasRedirectUri: !!redirectUri,
      }, preSaveId, fanId);
      return new Response(
        JSON.stringify({ success: false, error: "Missing required parameters", step: "missing_callback_params" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Bind the token exchange redirect URI to the browser origin that invoked
    // this function. The client must not be able to choose an arbitrary
    // Spotify-registered callback URL when exchanging an authorization code.
    const requestOrigin = req.headers.get("origin");
    let parsedRedirect: URL | null = null;
    try {
      parsedRedirect = new URL(redirectUri);
    } catch {
      parsedRedirect = null;
    }
    const isLocalDevelopment =
      parsedRedirect?.protocol === "http:" &&
      (parsedRedirect.hostname === "localhost" || parsedRedirect.hostname === "127.0.0.1");
    const validRedirect =
      !!requestOrigin &&
      !!parsedRedirect &&
      parsedRedirect.origin === requestOrigin &&
      parsedRedirect.pathname === "/callback/spotify" &&
      !parsedRedirect.search &&
      !parsedRedirect.hash &&
      (parsedRedirect.protocol === "https:" || isLocalDevelopment);

    if (!validRedirect) {
      await logFailure("invalid_redirect_uri", "Spotify callback URI did not match the invoking origin", {
        hasOrigin: !!requestOrigin,
        redirectPath: parsedRedirect?.pathname ?? null,
        redirectProtocol: parsedRedirect?.protocol ?? null,
      }, preSaveId, fanId);
      return new Response(
        JSON.stringify({ success: false, error: "Invalid Spotify callback address", step: "invalid_redirect_uri" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(preSaveId)) {
      return new Response(
        JSON.stringify({ success: false, error: "Invalid pre-save campaign", step: "invalid_presave_id" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (fanId != null && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(fanId)) {
      return new Response(
        JSON.stringify({ success: false, error: "Invalid fan reference", step: "invalid_fan_id" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (action != null && !["presave", "save_and_follow"].includes(action)) {
      return new Response(
        JSON.stringify({ success: false, error: "Invalid pre-save action", step: "invalid_action" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const clientId = Deno.env.get("SPOTIFY_CLIENT_ID");
    const clientSecret = Deno.env.get("SPOTIFY_CLIENT_SECRET");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    if (!clientId || !clientSecret || !supabaseUrl || !supabaseKey) {
      console.error("Spotify credentials not configured");
      await logFailure("spotify_credentials_missing", "SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET not set", {
        hasClientId: !!clientId, hasClientSecret: !!clientSecret,
      }, preSaveId, fanId);
      return new Response(
        JSON.stringify({ success: false, error: "Spotify not configured", step: "spotify_credentials_missing" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const db = createClient(supabaseUrl, supabaseKey);
    const { data: campaign, error: campaignError } = await db.from("pre_saves").select("id, spotify_artist_id").eq("id", preSaveId).eq("is_active", true).maybeSingle();
    if (campaignError || !campaign) return new Response(JSON.stringify({ success: false, error: "This pre-save campaign is unavailable." }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    if (fanId) {
      const { data: fan } = await db.from("presave_fans").select("id").eq("id", fanId).eq("pre_save_id", preSaveId).maybeSingle();
      if (!fan) return new Response(JSON.stringify({ success: false, error: "Invalid fan reference for this campaign." }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const clientIP = getClientIP(req);
    const geoData = await getGeoFromIP(clientIP);

    // Exchange code for tokens using the EXACT redirect URI the frontend used.
    const tokenResponse = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error("Token exchange failed", { status: tokenResponse.status });
      await logFailure(
        "token_exchange_failed",
        `Spotify token exchange returned ${tokenResponse.status}`,
        { status: tokenResponse.status, redirectUri },
        preSaveId, fanId,
      );
      return new Response(
        JSON.stringify({
          success: false,
          error: "Failed to exchange authorization code",
          step: "token_exchange_failed",

        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const tokens = await tokenResponse.json();
    const { access_token, refresh_token, expires_in } = tokens;

    // Fetch Spotify profile. Request both email and private-profile access in OAuth.
    let spotifyUserId: string | null = null;
    let spotifyEmail: string | null = null;
    try {
      const profileRes = await fetch("https://api.spotify.com/v1/me", {
        headers: { Authorization: `Bearer ${access_token}` },
      });
      if (profileRes.ok) {
        const profile = await profileRes.json();
        spotifyUserId = typeof profile.id === "string" ? profile.id : null;
        spotifyEmail = typeof profile.email === "string" ? profile.email : null;
        if (!spotifyUserId) {
          await logFailure("spotify_profile_missing_id", "Spotify profile response did not include a user ID", {
            status: profileRes.status, hasEmail: !!spotifyEmail,
          }, preSaveId, fanId);
        }
      } else {
        const responseText = await profileRes.text().catch(() => "");
        console.error("Spotify profile request failed", { status: profileRes.status });
        await logFailure("spotify_profile_request_failed", `Spotify profile request returned ${profileRes.status}`, {
          status: profileRes.status, response: responseText.slice(0, 500),
        }, preSaveId, fanId);
      }
    } catch (e) {
      const profileError = e instanceof Error ? e.message : "Unknown Spotify profile request error";
      console.error("Profile fetch failed:", profileError);
      await logFailure("spotify_profile_fetch_exception", profileError, {}, preSaveId, fanId);
    }

    if (!spotifyUserId || !access_token) {
      throw new Error("Spotify did not return your account profile. Please reconnect and approve the requested profile permissions.");
    }

    // A fan choosing Pre-save has authorized user-follow-modify.
    // Follow the campaign artist immediately using Spotify's current Library API.
    let artistFollowed = false;
    let artistFollowError: string | null = null;
    if (campaign.spotify_artist_id) {
      // The editor may store either a bare Spotify artist ID or a full URI.
      // Normalize both formats to exactly one spotify:artist: prefix.
      const rawArtistId = String(campaign.spotify_artist_id).trim();
      const artistId = rawArtistId.replace(/^spotify:artist:/i, "").trim();
      if (!/^[A-Za-z0-9]{22}$/.test(artistId)) {
        artistFollowError = "Campaign Spotify Artist ID is not a valid Spotify artist ID";
        await logFailure("artist_follow_invalid_id", artistFollowError, { storedValueHasUriPrefix: /^spotify:artist:/i.test(rawArtistId) }, preSaveId, fanId);
      } else {
        const artistUri = `spotify:artist:${artistId}`;
        try {
          const followResponse = await fetch(
            `https://api.spotify.com/v1/me/library?uris=${encodeURIComponent(artistUri)}`,
            { method: "PUT", headers: { Authorization: `Bearer ${access_token}` } },
          );
          if (followResponse.ok) artistFollowed = true;
          else {
            artistFollowError = `Spotify artist follow returned ${followResponse.status}`;
            console.error("Immediate Spotify artist follow failed", { status: followResponse.status, preSaveId });
            await logFailure("artist_follow_failed", artistFollowError, { status: followResponse.status }, preSaveId, fanId);
          }
        } catch (followError) {
          // Artist follow is an additional action: a transient Spotify failure
          // must never prevent the fan's core pre-save from being recorded.
          artistFollowError = followError instanceof Error ? followError.message : "Spotify artist follow request failed";
          console.error("Immediate Spotify artist follow request failed", { preSaveId, message: artistFollowError });
          await logFailure("artist_follow_request_failed", artistFollowError, {}, preSaveId, fanId);
        }
      }
    } else {
      artistFollowError = "Campaign has no Spotify artist ID";
    }
    const supabase = db;
    const selectionToken = crypto.randomUUID();
    const selectionTokenHash = await hashSelectionToken(selectionToken);
    const tokenExpiresAt = new Date(Date.now() + expires_in * 1000).toISOString();

    const { data: insertedAction, error: insertError } = await supabase.from("pre_save_actions").insert({
      pre_save_id: preSaveId,
      action_type: action || "save_and_follow",
      fan_id: fanId ?? null,
      fan_name: fanName ?? null,
      fan_email: (fanEmail ?? null)?.toLowerCase() ?? null,
      spotify_user_id: spotifyUserId,
      email: spotifyEmail,
      spotify_access_token: access_token,
      spotify_refresh_token: refresh_token,
      token_expires_at: tokenExpiresAt,
      completed: true,
      artist_followed: artistFollowed,
      artist_followed_at: artistFollowed ? new Date().toISOString() : null,
      playlist_selection_token_hash: selectionTokenHash,
      playlist_selection_expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      country: geoData.country,
      city: geoData.city,
    }).select("id").single();

    if (insertError) {
      console.error("Error storing pre-save action:", insertError);
      await logFailure(
        "presave_action_insert_failed",
        "Insert into pre_save_actions failed",
        { code: insertError.code },
        preSaveId, fanId,
      );
      return new Response(
        JSON.stringify({ success: false, error: "Failed to save pre-save", step: "presave_action_insert_failed" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    let playlists: Awaited<ReturnType<typeof listOwnedPlaylists>> = [];
    let playlistError: string | null = null;
    try { playlists = await listOwnedPlaylists(access_token, spotifyUserId); }
    catch { playlistError = "Spotify could not load your playlists. Retry below; your library pre-save is already confirmed."; }

    return new Response(
      JSON.stringify({ success: true, playlists, selectionToken, playlistError, artistFollowed, artistFollowError }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error: unknown) {
    console.error("Error in spotify-oauth-callback:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    await logFailure("unhandled_exception", message, {});
    return new Response(
      JSON.stringify({ success: false, error: "Could not complete Spotify authorization. Please return to the campaign and retry.", step: "unhandled_exception" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
