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
        throw new Error(invokeError?.message || data?.error || "Failed to complete authorization");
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

      try { sessionStorage.removeItem(`presave_fan_${preSaveId}`); } catch { /* Confirmation must survive storage restrictions. */ }
      // Keep a browser-local completion marker so reloading the campaign does not
      // show the visitor the same Spotify pre-save CTA again.
      try {
        if (preSaveId) localStorage.setItem(`mdistro_presaved_${preSaveId}`, "true");
      } catch {
        // Storage may be disabled; successful Spotify authorization still stands.
      }
      setStatus("success");
      setMessage("Pre-save confirmed! Your release is saved. You can now open it in Spotify.");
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
