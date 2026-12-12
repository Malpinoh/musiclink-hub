import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, CheckCircle, XCircle, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { logApiError } from "@/lib/apiLogger";
import { clearPresaveState, validatePresaveState } from "@/lib/spotifyOAuthState";

const getSpotifyContentUrl = (spotifyUri: string | null, albumId: string | null): string | null => {
  if (spotifyUri) {
    if (spotifyUri.startsWith("https://open.spotify.com/")) {
      try {
        const url = new URL(spotifyUri);
        if (url.hostname === "open.spotify.com" && /^\/(album|track|artist|playlist|episode|show)\/[A-Za-z0-9]+/.test(url.pathname)) {
          return url.toString();
        }
      } catch { /* Fall through to the Spotify URI parser. */ }
    }

    const match = spotifyUri.match(/^spotify:(album|track|artist|playlist|episode|show):([A-Za-z0-9]+)$/);
    if (match) return `https://open.spotify.com/${match[1]}/${match[2]}`;
  }

  return albumId ? `https://open.spotify.com/album/${encodeURIComponent(albumId)}` : null;
};

const SpotifyCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");
  const [returnPath, setReturnPath] = useState<string | null>(null);
  const [spotifyContentUrl, setSpotifyContentUrl] = useState<string | null>(null);
  const [playlists, setPlaylists] = useState<Array<{ id: string; name: string; image: string | null; tracks: number; owner: string }>>([]);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>("");
  const [savingPlaylist, setSavingPlaylist] = useState(false);
  const [preSaveIdForPlaylist, setPreSaveIdForPlaylist] = useState<string | null>(null);
  const [playlistSelectionToken, setPlaylistSelectionToken] = useState<string | null>(null);
  const [playlistError, setPlaylistError] = useState<string | null>(null);
  const [loadingPlaylists, setLoadingPlaylists] = useState(false);
  const [playlistConfirmed, setPlaylistConfirmed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void handleCallback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCallback = async () => {
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const error = searchParams.get("error");

    if (!state) {
      setStatus("error");
      setMessage("Invalid callback parameters.");
      logApiError({
        category: "spotify_oauth",
        step: "callback_missing_params",
        message: "Spotify callback missing code or state",
        context: { hasCode: !!code, hasState: !!state },
      });
      return;
    }

    let verifiedPreSaveId: string | null = null;
    let verifiedFanId: string | null = null;
    try {
      const stateData = validatePresaveState(state, sessionStorage, window.location.origin);
      const { preSaveId, action, returnUrl, redirectUri, fanId, nonce } = stateData;
      verifiedPreSaveId = preSaveId;
      setPreSaveIdForPlaylist(preSaveId);
      verifiedFanId = fanId ?? null;
      setReturnPath(returnUrl);
      // Consume before exchange: a code must never be exchanged twice.
      clearPresaveState(nonce, sessionStorage);
      if (error) throw new Error("Authorization was cancelled or denied. Return to the campaign to try again in your browser.");
      if (!code) throw new Error("Spotify did not return an authorization code. Return to the campaign and retry.");

      // Recover fan name/email from sessionStorage
      let fanName: string | null = null;
      let fanEmail: string | null = null;
      try {
        const cached = sessionStorage.getItem(`presave_fan_${preSaveId}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          fanName = parsed.name ?? null;
          fanEmail = parsed.email ?? null;
        }
      } catch {/* ignore */}

      const { data, error: invokeError } = await supabase.functions.invoke("spotify-oauth-callback", {
        body: { code, preSaveId, action, fanId, fanName, fanEmail, redirectUri },
      });

      if (invokeError || !data?.success) {
        let detail = data?.error || data?.message;
        if (!detail && invokeError && "context" in invokeError && invokeError.context instanceof Response) {
          const payload = await invokeError.context.json().catch(() => ({}));
          detail = payload?.error || payload?.message || payload?.step;
        }
        throw new Error(detail || invokeError?.message || "Failed to complete authorization");
      }

      // Resolve the release's Spotify destination only after the server confirms
      // the pre-save operation. The public campaign record already exposes these
      // fields to visitors, so this uses the same read path.
      const { data: release, error: releaseError } = await supabase
        .from("pre_saves")
        .select("spotify_uri, spotify_album_id")
        .eq("id", preSaveId)
        .maybeSingle();

      if (releaseError) {
        console.warn("Could not load Spotify release destination:", releaseError);
      } else if (release) {
        setSpotifyContentUrl(getSpotifyContentUrl(release.spotify_uri, release.spotify_album_id));
      }

      setPlaylists(Array.isArray(data.playlists) ? data.playlists : []);
      setPlaylistSelectionToken(typeof data.selectionToken === "string" ? data.selectionToken : null);
      try { sessionStorage.removeItem(`presave_fan_${preSaveId}`); } catch { /* Confirmation must survive storage restrictions. */ }
      setPlaylistError(data.playlistError || null);
      setStatus("success");
      setMessage("Your Spotify library pre-save is confirmed. Playlist pre-add is optional: choose a playlist you own for release day.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      console.error("Callback error:", err);
      setStatus("error");
      setMessage(msg);
      logApiError({
        category: "spotify_oauth",
        step: "callback_exchange_failed",
        message: msg,
        preSaveId: verifiedPreSaveId,
        fanId: verifiedFanId,
        context: { hasCode: !!code, hasState: !!state },
      });
    }
  };

  const handlePlaylistSelection = async () => {
    if (!selectedPlaylistId || !preSaveIdForPlaylist || !playlistSelectionToken) return;
    setSavingPlaylist(true);
    try {
      const { data, error } = await supabase.functions.invoke("save-presave-playlist", {
        body: { preSaveId: preSaveIdForPlaylist, playlistId: selectedPlaylistId, selectionToken: playlistSelectionToken },
      });
      if (error || !data?.success) {
        let detail = data?.error;
        if (!detail && error && "context" in error && error.context instanceof Response) {
          detail = (await error.context.json().catch(() => ({}))).error;
        }
        throw new Error(detail || "Could not save your playlist choice. Please retry.");
      }
      try { localStorage.setItem(`mdistro_presaved_${preSaveIdForPlaylist}`, "true"); } catch { /* Optional browser marker. */ }
      setMessage("Pre-save confirmed! Your selected playlist is saved. MDistro Link will add the release tracks when they are available.");
      setPlaylists([]);
      setPlaylistSelectionToken(null);
      setPlaylistConfirmed(true);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save your playlist choice.");
    } finally {
      setSavingPlaylist(false);
    }
  };

  const retryPlaylists = async () => {
    if (!playlistSelectionToken || !preSaveIdForPlaylist) return;
    setLoadingPlaylists(true);
    try {
      const { data, error } = await supabase.functions.invoke("save-presave-playlist", { body: { operation: "list", preSaveId: preSaveIdForPlaylist, selectionToken: playlistSelectionToken } });
      if (error || !data?.success) {
        let detail = data?.error;
        if (!detail && error && "context" in error && error.context instanceof Response) detail = (await error.context.json().catch(() => ({}))).error;
        throw new Error(detail || "Spotify could not load your playlists. Please retry.");
      }
      setPlaylists(data.playlists || []);
      setPlaylistError(null);
    } catch (err) { setPlaylistError(err instanceof Error ? err.message : "Please retry loading playlists."); }
    finally { setLoadingPlaylists(false); }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        {status === "loading" && (
          <>
            <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
            <h1 className="font-display text-xl font-bold mb-2">Connecting to Spotify...</h1>
            <p className="text-muted-foreground">Please wait while we complete your pre-save.</p>
          </>
        )}
        {status === "success" && (
          <>
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h1 className="font-display text-xl font-bold mb-2">You're in! 🎉</h1>
            <p className="text-muted-foreground mb-5">{message}</p>
            {playlists.length > 0 ? (
              <div className="mb-4 rounded-xl border p-4 text-left">
                <h2 className="mb-2 font-semibold">Choose your Spotify playlist</h2>
                <p className="mb-3 text-sm text-muted-foreground">The release tracks will be added to this playlist when the music is available.</p>
                <div className="max-h-64 space-y-2 overflow-y-auto">
                  {playlists.map((playlist) => (
                    <button key={playlist.id} type="button" onClick={() => setSelectedPlaylistId(playlist.id)} className={`flex w-full items-center gap-3 rounded-lg border p-2 text-left ${selectedPlaylistId === playlist.id ? "border-green-500 bg-green-500/10" : "border-border"}`}>
                      {playlist.image ? <img src={playlist.image} alt="" className="h-10 w-10 rounded object-cover" /> : <div className="h-10 w-10 rounded bg-muted" />}
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{playlist.name}</span><span className="block text-xs text-muted-foreground">{playlist.tracks} tracks · {playlist.owner}</span></span>
                      {selectedPlaylistId === playlist.id ? <CheckCircle className="h-5 w-5 text-green-500" /> : null}
                    </button>
                  ))}
                </div>
                <Button className="mt-3 w-full" disabled={!selectedPlaylistId || savingPlaylist} onClick={handlePlaylistSelection}>{savingPlaylist ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Confirm playlist</Button>
              </div>
            ) : !playlistConfirmed ? (
              <p className="mb-4 text-sm text-amber-600">You have no available playlists owned by this account. You can create one in Spotify and retry, or return to the campaign. Your library pre-save remains confirmed.</p>
            ) : null}
            {!playlistConfirmed && playlistSelectionToken && (
              <div className="mb-4">
                {playlistError && <p role="alert" className="mb-2 text-sm text-destructive">{playlistError}</p>}
                <Button variant="outline" disabled={loadingPlaylists || savingPlaylist} onClick={retryPlaylists}>{loadingPlaylists ? "Loading playlists..." : "Retry loading playlists"}</Button>
              </div>
            )}
            {spotifyContentUrl ? (
              <Button className="mb-3 w-full" onClick={() => window.location.assign(spotifyContentUrl)}>
                <ExternalLink className="w-4 h-4 mr-2" />
                Open in Spotify
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground mb-4">
                Your pre-save is complete. The Spotify release link is not available yet.
              </p>
            )}
            {returnPath && (
              <Button variant="outline" className="w-full" onClick={() => navigate(returnPath)}>
                Return to campaign
              </Button>
            )}
          </>
        )}
        {status === "error" && (
          <>
            <XCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h1 className="font-display text-xl font-bold mb-2">Something went wrong</h1>
            <p className="text-muted-foreground mb-4">{message}</p>
            <Button onClick={() => returnPath ? navigate(returnPath) : navigate(-1)}>{returnPath ? "Return to campaign" : "Go Back"}</Button>
          </>
        )}
      </div>
    </div>
  );
};

export default SpotifyCallback;
