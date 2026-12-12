import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

import { corsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { z } from "npm:zod@3";
import { addAlbumToSelectedPlaylist, shouldAddSelectedPlaylist, refreshSpotifyCredentials, spotifyRequest, SpotifyError } from "../_shared/spotifyPlaylists.ts";

async function sendReleaseEmail(email: string, name: string, preSave: { title: string; artist: string; artwork_url: string | null; artist_slug: string; slug: string }): Promise<{ ok: boolean; error?: string }> {
  const brevoKey = Deno.env.get("BREVO_API_KEY");
  if (!brevoKey) return { ok: false, error: "BREVO_API_KEY missing" };
  try {
    const listenUrl = `https://track-nexus-io.lovable.app/listen/${preSave.artist_slug}-${preSave.slug}`;
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": brevoKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: { name: "MDistro Link", email: "no-reply@malpinohdistro.com.ng" },
        to: [{ email, name }],
        subject: `🎵 ${preSave.title} by ${preSave.artist} is out!`,
        htmlContent: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#0a0a0a;color:#fff;padding:24px;">
            ${preSave.artwork_url ? `<img src="${preSave.artwork_url}" alt="${preSave.title}" style="width:100%;border-radius:12px;margin-bottom:24px;" />` : ""}
            <h1 style="font-size:28px;margin:0 0 8px;">${preSave.title} is out now!</h1>
            <p style="font-size:16px;color:#a0a0a0;margin:0 0 24px;">${preSave.artist}</p>
            <p style="font-size:14px;line-height:1.6;">Hi ${name}, you pre-saved this release — it's now in your Spotify library and ready to stream.</p>
            <a href="${listenUrl}" style="display:inline-block;background:#1DB954;color:#000;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:600;margin-top:16px;">Listen now</a>
            <p style="font-size:12px;color:#666;margin-top:32px;">Powered by MDistro Link</p>
          </div>`,
      }),
    });
    if (!res.ok) return { ok: false, error: await res.text() };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "send error" };
  }
}

serve(async (req) => {
  const reply = (data: object, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ success: false, error: "Method not allowed" }, 405);
  const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const clientId = Deno.env.get("SPOTIFY_CLIENT_ID"), clientSecret = Deno.env.get("SPOTIFY_CLIENT_SECRET");
  if (!url || !key || !clientId || !clientSecret) return reply({ success: false, error: "Server configuration unavailable" }, 503);
  // The existing cron sends the internal service credential. Also permit a
  // verified application admin for operational checks, never ordinary visitors.
  const bearer = req.headers.get("Authorization")?.replace(/^Bearer /, "");
  const supabase = createClient(url, key);
  if (bearer !== key) {
    if (!bearer) return reply({ success: false, error: "Unauthorized" }, 401);
    const { data, error } = await supabase.auth.getUser(bearer);
    if (error || !data.user) return reply({ success: false, error: "Unauthorized" }, 401);
    const { data: role } = await supabase.from("user_roles").select("id").eq("user_id", data.user.id).eq("role", "admin").maybeSingle();
    if (!role) return reply({ success: false, error: "Admin access required" }, 403);
  }
  const parsed = z.object({ dryRun: z.boolean().optional() }).strict().safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({ success: false, error: "Invalid request" }, 400);
  if (parsed.data.dryRun) return reply({ success: true, configured: true, dryRun: true });
  const owner = crypto.randomUUID();
  const { data: claimed, error: claimError } = await supabase.rpc("claim_presave_worker", { _owner: owner });
  if (claimError) return reply({ success: false, error: "Worker lock unavailable" }, 503);
  if (!claimed) return reply({ success: true, skipped: "Another worker is running" });
  const deadline = Date.now() + 8 * 60 * 1000;
  let saved = 0, followed = 0, playlisted = 0, emailed = 0, errors = 0;
  try {
    // Fetch complete sets before updating flags (offset pagination must not
    // shift when processing removes rows from the pending set).
    const releases: any[] = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await supabase.from("pre_saves")
        .select("id,release_date,spotify_album_id,spotify_artist_id,title,artist,artwork_url,artist_slug,slug,auto_follow_artist,send_release_email")
        .eq("is_released", true).not("spotify_album_id", "is", null).order("id").range(offset, offset + 499);
      if (error) throw new Error("Released campaigns could not be read");
      releases.push(...data);
      if (data.length < 500) break;
    }
    for (const ps of releases) {
      // Both explicit released state and the campaign date must permit writes.
      if (ps.release_date && (!Number.isFinite(Date.parse(ps.release_date)) || Date.parse(ps.release_date) > Date.now())) continue;
      const actions: any[] = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await supabase.from("pre_save_actions").select("*").eq("pre_save_id", ps.id)
          .eq("completed", true).not("spotify_refresh_token", "is", null).order("id").range(offset, offset + 499);
        if (error) throw new Error("Fan actions could not be read");
        actions.push(...data);
        if (data.length < 500) break;
      }
      for (const action of actions) {
        if (Date.now() >= deadline) return reply({ success: true, saved, followed, playlisted, emailed, errors, deferred: true });
        if (action.spotify_retry_after && Date.parse(action.spotify_retry_after) > Date.now()) continue;
        if (action.library_saved && (!ps.auto_follow_artist || action.artist_followed || !ps.spotify_artist_id) && (!action.selected_playlist_id || action.playlist_added) && (!ps.send_release_email || action.email_sent || !(action.fan_email || action.email))) continue;
        let token = action.spotify_access_token;
        const updates: Record<string, unknown> = { last_error: null, spotify_retry_after: null };
        try {
          if (!token || !action.token_expires_at || Date.parse(action.token_expires_at) <= Date.now()) {
            const credentials = await refreshSpotifyCredentials(action.spotify_refresh_token, clientId, clientSecret);
            const { error } = await supabase.from("pre_save_actions").update(credentials).eq("id", action.id);
            if (error) throw new Error("Refreshed credentials could not be stored");
            token = credentials.spotify_access_token;
          }
          // Preserve independent library/follow/email operations if a playlist
          // operation fails. Stop additional Spotify calls on a rate limit.
          let blocked = false;
          const attempt = async (operation: () => Promise<void>) => {
            if (blocked) return;
            try { await operation(); }
            catch (error) {
              errors++;
              updates.last_error = error instanceof SpotifyError ? error.message : "Release-day operation failed; retry will reconcile Spotify first.";
              if (error instanceof SpotifyError && error.status === 429) {
                blocked = true;
                updates.spotify_retry_after = new Date(Date.now() + Math.max(error.retryAfter, 60) * 1000).toISOString();
              }
              if (error instanceof SpotifyError && error.status === 401) updates.token_expires_at = new Date(0).toISOString();
              console.error("presave_operation_failed", { status: error instanceof SpotifyError ? error.status : null });
            }
          };
          if (!action.library_saved) await attempt(async () => {
            await spotifyRequest(`https://api.spotify.com/v1/me/albums?ids=${encodeURIComponent(ps.spotify_album_id)}`, token, { method: "PUT" });
            updates.library_saved = true; updates.library_saved_at = new Date().toISOString(); saved++;
          });
          if (ps.auto_follow_artist && !action.artist_followed && ps.spotify_artist_id) await attempt(async () => {
            await spotifyRequest(`https://api.spotify.com/v1/me/following?type=artist&ids=${encodeURIComponent(ps.spotify_artist_id)}`, token, { method: "PUT" });
            updates.artist_followed = true; updates.artist_followed_at = new Date().toISOString(); followed++;
          });
          if (shouldAddSelectedPlaylist(action, { ...ps, is_released: true })) await attempt(async () => {
            await addAlbumToSelectedPlaylist(token, action.selected_playlist_id, ps.spotify_album_id, action.spotify_user_id);
            updates.playlist_added = true; updates.playlist_added_at = new Date().toISOString(); playlisted++;
          });
          if (ps.send_release_email && !action.email_sent) {
            const to = action.fan_email || action.email;
            if (to) {
              const result = await sendReleaseEmail(to, action.fan_name || "there", ps);
              if (result.ok) { updates.email_sent = true; updates.email_sent_at = new Date().toISOString(); emailed++; }
              else { updates.last_error = "Release email could not be sent; will retry."; errors++; }
            }
          }
          const { error } = await supabase.from("pre_save_actions").update(updates).eq("id", action.id);
          if (error) throw new Error("Operation results could not be stored");
        } catch {
          errors++;
          await supabase.from("pre_save_actions").update({ last_error: "Release-day processing failed. Will retry safely." }).eq("id", action.id);
        }
      }
    }
    return reply({ success: true, saved, followed, playlisted, emailed, errors });
  } catch {
    return reply({ success: false, error: "Release-day processing could not finish. Please check server logs." }, 503);
  } finally {
    const { error } = await supabase.rpc("release_presave_worker", { _owner: owner });
    if (error) console.error("presave_worker_unlock_failed", { code: error.code });
  }
});
