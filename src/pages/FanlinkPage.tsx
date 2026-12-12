import { getCurrentShareUrl } from "@/lib/shareUrl";
import { useParams, Link } from "react-router-dom";
import { trackEvent } from "@/lib/analytics";
import { motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { Share2, Copy, Check, ExternalLink, Loader2, Music2 } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import demoArtwork from "@/assets/demo-artwork.jpg";
import MetaTags from "@/components/MetaTags";
import MonetagTag from "@/components/monetization/MonetagTag";
import { buildFanlinkMeta } from "@/lib/seoMeta";
import { RetargetingPixels, trackTikTokFanlinkEvent } from "@/components/RetargetingPixels";

import FanContactForm from "@/components/FanContactForm";
import { getShareableFanlinkUrl } from "@/lib/shareUrl";
import logo from "@/assets/logo.png";
import {
  SpotifyIcon,
  AppleMusicIcon,
  YouTubeIcon,
  AudiomackIcon,
  BoomplayIcon,
  DeezerIcon,
  TidalIcon,
  AmazonMusicIcon,
  SoundCloudIcon,
  ShazamIcon,
} from "@/components/icons/PlatformIcons";

const platformConfig: Record<string, { icon: React.ReactNode; color: string }> = {
  spotify: { icon: <SpotifyIcon />, color: "#1DB954" },
  apple_music: { icon: <AppleMusicIcon />, color: "#FA243C" },
  youtube: { icon: <YouTubeIcon />, color: "#FF0000" },
  audiomack: { icon: <AudiomackIcon />, color: "#FFA500" },
  boomplay: { icon: <BoomplayIcon />, color: "#FFCC00" },
  deezer: { icon: <DeezerIcon />, color: "#FEAA2D" },
  tidal: { icon: <TidalIcon />, color: "#00FFFF" },
  amazon: { icon: <AmazonMusicIcon />, color: "#FF9900" },
  soundcloud: { icon: <SoundCloudIcon />, color: "#FF5500" },
  shazam: { icon: <ShazamIcon />, color: "#0088FF" },
};

const formatPlatformName = (key: string) => {
  const names: Record<string, string> = {
    spotify: "Spotify",
    apple_music: "Apple Music",
    youtube: "YouTube Music",
    audiomack: "Audiomack",
    boomplay: "Boomplay",
    deezer: "Deezer",
    tidal: "Tidal",
    amazon: "Amazon Music",
    soundcloud: "SoundCloud",
    shazam: "Shazam",
  };
  return names[key] || key;
};

function getContrastColor(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? "#000000" : "#ffffff";
}

interface Fanlink {
  id: string;
  title: string;
  artist: string;
  artist_slug: string;
  slug: string;
  artwork_url: string | null;
  release_date: string | null;
  release_type: string | null;
  content_type: string | null;
  tracklist: unknown;
  total_tracks: number | null;
  isrc: string | null;
  upc: string | null;
  is_published: boolean | null;
  expires_at: string | null;
  collect_email: boolean | null;
  collect_phone: boolean | null;
  require_contact: boolean | null;
  user_id: string;
  lyrics?: string | null;
  credits?: string | null;
  meta_pixel_id?: string | null;
  tiktok_pixel_id?: string | null;
  google_analytics_id?: string | null;
}


interface PlatformLink {
  id: string;
  platform_name: string;
  platform_url: string;
  display_order: number;
}

interface PresaveDestination extends PlatformLink {
  action_type: "presave" | "preadd" | "listen" | "notify";
}


interface TikTokAttribution {
  ttclid?: string;
  campaignId?: string;
  campaignName?: string;
  adgroupId?: string;
  adgroupName?: string;
  adId?: string;
  adName?: string;
  source?: string;
  medium?: string;
  content?: string;
  term?: string;
}

const TIKTOK_ATTRIBUTION_STORAGE_KEY = "mdistro_tiktok_attribution";

function getTikTokAttribution(): TikTokAttribution {
  try {
    const params = new URLSearchParams(window.location.search);
    const current: TikTokAttribution = {};
    const read = (keys: string[]) => keys.map((key) => params.get(key)).find(Boolean) || undefined;
    current.ttclid = read(["ttclid"]);
    current.campaignId = read(["utm_campaign_id", "campaign_id"]);
    current.campaignName = read(["utm_campaign", "campaign_name"]);
    current.adgroupId = read(["utm_adgroup_id", "adgroup_id"]);
    current.adgroupName = read(["utm_adgroup", "adgroup_name"]);
    current.adId = read(["utm_ad_id", "ad_id"]);
    current.adName = read(["utm_ad", "ad_name"]);
    current.source = read(["utm_source"]);
    current.medium = read(["utm_medium"]);
    current.content = read(["utm_content"]);
    current.term = read(["utm_term"]);

    const hasCurrent = Object.values(current).some(Boolean);
    if (hasCurrent) sessionStorage.setItem(TIKTOK_ATTRIBUTION_STORAGE_KEY, JSON.stringify(current));

    const stored = sessionStorage.getItem(TIKTOK_ATTRIBUTION_STORAGE_KEY);
    if (!stored) return current;
    return { ...JSON.parse(stored), ...current };
  } catch {
    return {};
  }
}

interface LinkThemeData {
  background_color: string;
  button_color: string;
  text_color: string;
  font_family: string;
  layout_style: string;
  theme_mode: string;
  logo_url: string | null;
  background_image_url: string | null;
}

const FanlinkPage = () => {
  const { artist, song, id, key } = useParams();
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [loading, setLoading] = useState(true);
  const [fanlink, setFanlink] = useState<Fanlink | null>(null);
  const [platformLinks, setPlatformLinks] = useState<PlatformLink[]>([]);
  const [presaveLinks, setPresaveLinks] = useState<PresaveDestination[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [theme, setTheme] = useState<LinkThemeData | null>(null);
  const [showContactForm, setShowContactForm] = useState(false);
  const [moreFromArtist, setMoreFromArtist] = useState<
    { id: string; title: string; slug: string; artist_slug: string; artwork_url: string | null }[]
  >([]);
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const currentUrl = getCurrentShareUrl();
  const tiktokAttribution = getTikTokAttribution();
  
  // Generate shareable URL that works with social media crawlers
  const shareableUrl = artist && song 
    ? getShareableFanlinkUrl(artist, song) 
    : currentUrl;

  useEffect(() => {
    fetchFanlink();
  }, [artist, song, id, key]);

  // Track a real fan-link content view after its record has loaded.
  useEffect(() => {
    if (!fanlink) return;
    trackTikTokFanlinkEvent("ViewContent", {
      content_id: fanlink.id,
      content_name: fanlink.title,
      description: `${fanlink.artist} - ${fanlink.title}`,
    });
  }, [fanlink?.id]);

  const fetchFanlink = async () => {
    try {
      let query = supabase.from("fanlinks").select("*");
      
      if (id) {
        query = query.eq("id", id);
      } else if (key) {
        // /release/:key and /track/:key — resolve by slug, UPC or ISRC
        query = query.or(`slug.eq.${key},upc.eq.${key},isrc.eq.${key}`).limit(1);
      } else if (artist && song) {
        query = query.eq("artist_slug", artist).eq("slug", song);
      }

      const { data: fanlinkData, error: fanlinkError } = await query.maybeSingle();

      if (fanlinkError) throw fanlinkError;
      
      if (!fanlinkData) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setFanlink(fanlinkData);

      // Check if contact collection is enabled
      if (fanlinkData.collect_email || fanlinkData.collect_phone) {
        setShowContactForm(true);
      }

      // Fetch platform links
      const { data: linksData, error: linksError } = await supabase
        .from("platform_links")
        .select("*")
        .eq("fanlink_id", fanlinkData.id)
        .eq("is_active", true)
        .order("display_order");

      if (linksError) throw linksError;
      // Keep released listening destinations separate from pre-release campaign actions.
      setPlatformLinks(linksData || []);

      // If this fanlink is the release-day destination for an active, unreleased
      // campaign, show that campaign's Pre-Save / Pre-Add destinations as well.
      // This is optional: a missing campaign or campaign-link query must not
      // prevent the normal fanlink from loading.
      const { data: campaigns, error: campaignsError } = await supabase
        .from("pre_saves")
        .select("id, release_date, is_released")
        .eq("target_fanlink_id", fanlinkData.id)
        .eq("is_active", true)
        .eq("is_released", false)
        .order("created_at", { ascending: false })
        .limit(10)
        .returns<Array<{ id: string; release_date: string | null; is_released: boolean | null }>>();

      if (campaignsError) {
        console.warn("Could not load linked pre-save campaign:", campaignsError);
        setPresaveLinks([]);
      } else {
        const now = Date.now();
        const activeCampaign = (campaigns || []).find(
          (campaign) => !campaign.is_released &&
            (!campaign.release_date || new Date(campaign.release_date).getTime() > now),
        );

        if (activeCampaign) {
          const { data: campaignDestinations, error: campaignLinksError } = await supabase
            .from("presave_streaming_links")
            .select("id, platform_name, platform_url, display_order, action_type")
            .eq("pre_save_id", activeCampaign.id)
            .order("display_order")
            .returns<PresaveDestination[]>();

          if (campaignLinksError) {
            console.warn("Could not load pre-save campaign destinations:", campaignLinksError);
            setPresaveLinks([]);
          } else {
            setPresaveLinks(
              (campaignDestinations || []).filter(
                (destination) => destination.action_type !== "listen" && !!destination.platform_url,
              ),
            );
          }
        } else {
          setPresaveLinks([]);
        }
      }

      // Load theme
      const { data: themeData } = await supabase
        .from("link_themes")
        .select("*")
        .eq("link_id", fanlinkData.id)
        .maybeSingle();

      if (themeData) setTheme(themeData as LinkThemeData);

      // Discography mesh: other published links by the same artist
      supabase
        .from("fanlinks")
        .select("id, title, slug, artist_slug, artwork_url")
        .eq("artist_slug", fanlinkData.artist_slug)
        .eq("is_published", true)
        .neq("id", fanlinkData.id)
        .order("created_at", { ascending: false })
        .limit(6)
        .then(({ data }) => setMoreFromArtist(data || []));

      trackEvent(
        fanlinkData.content_type === "release" ? "release_page_view" : "track_page_view",
        { fanlink_id: fanlinkData.id, title: fanlinkData.title, artist: fanlinkData.artist }
      );

      // Log page view click with geo tracking via edge function
      try {
        await supabase.functions.invoke("track-geo", {
          body: {
            type: "click",
            id: fanlinkData.id,
            platform_name: null, // Page view, not platform click
            content_type: fanlinkData.content_type || "track",
            user_agent: navigator.userAgent,
            device_type: /mobile/i.test(navigator.userAgent) ? "mobile" : "desktop",
            tiktok_attribution: tiktokAttribution,
          },
        });
      } catch (geoError) {
        console.error("Geo tracking error:", geoError);
        // Fallback to direct insert without geo
        await supabase.from("clicks").insert({
          fanlink_id: fanlinkData.id,
          content_type: fanlinkData.content_type || "track",
          user_agent: navigator.userAgent,
          device_type: /mobile/i.test(navigator.userAgent) ? "mobile" : "desktop",
        });
      }

    } catch (error) {
      console.error("Error fetching fanlink:", error);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  // Hand off platform clicks to the native streaming app when the platform
  // supports a web/app link on the device. HTTPS links are intentionally kept
  // as the universal fallback because iOS/Android can route them to the
  // installed app, while users without the app still reach the web player.
  //
  // Spotify is the one platform where we use its documented Android deeplink
  // when possible. Spotify recommends its native `spotify:` URI on Android;
  // iOS uses the HTTPS link so Universal Links can open Spotify without the
  // extra confirmation associated with custom schemes.
  const getPlatformAppUrl = (platformName: string, platformUrl: string): string | null => {
    if (!platformUrl) return null;

    try {
      const url = new URL(platformUrl);
      const isAndroid = /android/i.test(navigator.userAgent);

      if (
        isAndroid &&
        platformName === "spotify" &&
        url.hostname === "open.spotify.com"
      ) {
        const parts = url.pathname.split("/").filter(Boolean);
        const resourceType = parts[0];
        const resourceId = parts[1];

        if (resourceType && resourceId) {
          return `spotify:${resourceType}:${resourceId}`;
        }
      }
    } catch {
      // Invalid/non-HTTP URLs simply use the configured destination below.
    }

    return null;
  };

  const openPlatformLink = (platformName: string, platformUrl: string) => {
    const appUrl = getPlatformAppUrl(platformName, platformUrl);

    if (!appUrl) {
      window.location.assign(platformUrl);
      return;
    }

    let fallbackTimer: number | undefined;
    let appOpened = false;

    const cleanup = () => {
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        appOpened = true;
        cleanup();
      }
    };

    const handlePageHide = () => {
      appOpened = true;
      cleanup();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);

    // If the native app is not installed (or the browser blocks the custom
    // scheme), return to the platform HTTPS URL after a short handoff window.
    fallbackTimer = window.setTimeout(() => {
      cleanup();
      if (!appOpened) window.location.assign(platformUrl);
    }, 1200);

    try {
      window.location.assign(appUrl);
    } catch {
      cleanup();
      window.location.assign(platformUrl);
    }
  };

  const handlePlatformClick = (platformName: string) => {
    if (!fanlink) return;

    trackEvent("link_clicked", {
      type: "fanlink",
      content_type: fanlink.content_type || "track",
      platform: platformName,
      fanlink_id: fanlink.id,
    });

    const payload = {
      type: "click",
      id: fanlink.id,
      platform_name: platformName,
      content_type: fanlink.content_type || "track",
      user_agent: navigator.userAgent,
      device_type: /mobile/i.test(navigator.userAgent) ? "mobile" : "desktop",
      tiktok_attribution: tiktokAttribution,
    };

    // keepalive so the click still lands when the browser navigates away
    // (in-app browsers often ignore target="_blank" and replace the page).
    const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/track-geo`;
    fetch(url, {
      method: "POST",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      },
      body: JSON.stringify(payload),
    }).catch(async () => {
      // Fallback: direct insert (loses geo data but keeps the click)
      await supabase.from("clicks").insert({
        fanlink_id: fanlink.id,
        platform_name: platformName,
        content_type: fanlink.content_type || "track",
        user_agent: navigator.userAgent,
        device_type: payload.device_type,
      });
    });
  };


  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(shareableUrl);
    setCopied(true);
    toast.success("Link copied! This link works with social media previews.");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (navigator.share && fanlink) {
      try {
        await navigator.share({
          title: `${fanlink.title} by ${fanlink.artist}`,
          text: `Listen to ${fanlink.title} on all platforms`,
          url: shareableUrl,
        });
      } catch {
        handleCopyLink();
      }
    } else {
      handleCopyLink();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (notFound || !fanlink) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <Music2 className="w-16 h-16 text-muted-foreground mb-4" />
        <h1 className="font-display text-2xl font-bold mb-2">Fanlink Not Found</h1>
        <p className="text-muted-foreground mb-6">This link doesn't exist or has been removed.</p>
        <Button variant="hero" asChild>
          <Link to="/">Go Home</Link>
        </Button>
      </div>
    );
  }

  // Check if disabled or expired
  const isExpired = fanlink.expires_at && new Date(fanlink.expires_at) < new Date();
  const isDisabled = fanlink.is_published === false;

  if (isDisabled || isExpired) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <Music2 className="w-16 h-16 text-muted-foreground mb-4" />
        <h1 className="font-display text-2xl font-bold mb-2">
          {isExpired ? "Link Expired" : "Link Unavailable"}
        </h1>
        <p className="text-muted-foreground mb-6">
          {isExpired ? "This link has expired and is no longer available." : "This link has been disabled by the creator."}
        </p>
        <Button variant="hero" asChild>
          <Link to="/">Go Home</Link>
        </Button>
      </div>
    );
  }

  const isRelease = fanlink.content_type === "release";
  const tracklist = Array.isArray(fanlink.tracklist)
    ? (fanlink.tracklist as Array<{ track_number?: number; title?: string; duration_ms?: number | null }>)
    : [];

  return (
    <div
      className="mdistro-fanlink-page min-h-screen relative overflow-hidden bg-background"
      style={{
        backgroundColor: theme?.background_color || undefined,
        color: theme?.text_color || undefined,
        fontFamily: theme?.font_family || undefined,
      }}
    >
      <RetargetingPixels
        metaPixelId={fanlink.meta_pixel_id}
        tiktokPixelId={fanlink.tiktok_pixel_id}
        googleAnalyticsId={fanlink.google_analytics_id}
      />
      {/* Dynamic metadata: OG, Twitter, JSON-LD, canonical */}
      <MetaTags
        meta={buildFanlinkMeta({
          title: fanlink.title,
          artist: fanlink.artist,
          artistSlug: fanlink.artist_slug,
          slug: fanlink.slug,
          artworkUrl: fanlink.artwork_url,
          contentType: fanlink.content_type,
          releaseType: fanlink.release_type,
          releaseDate: fanlink.release_date,
          isrc: fanlink.isrc,
          upc: fanlink.upc,
          totalTracks: fanlink.total_tracks,
          tracklist: tracklist,
          platforms: platformLinks.map((p) => ({
            platform_name: formatPlatformName(p.platform_name),
            platform_url: p.platform_url,
          })),
        })}
      />

      {/* Monetag tag — only for artists with an active monetization zone */}
      <MonetagTag userId={fanlink.user_id} />



      {/* Ambient background */}
      <div className="absolute inset-0 z-0" aria-hidden>
        {theme?.background_image_url ? (
          <img src={theme.background_image_url} alt="" className="w-full h-full object-cover opacity-30" />
        ) : (
          <img
            src={fanlink.artwork_url || demoArtwork}
            alt=""
            loading="lazy"
            className="w-full h-full object-cover opacity-25 blur-3xl scale-125"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/90 to-background"
          style={theme ? { background: `linear-gradient(to bottom, ${theme.background_color}B3, ${theme.background_color}E6, ${theme.background_color})` } : undefined}
        />
        {!theme && <div className="absolute inset-0 opacity-70" style={{ background: "var(--gradient-mesh)" }} />}
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-30 px-4 sm:px-5 py-3 flex justify-between items-center backdrop-blur-2xl bg-background/30 border-b border-white/10">
          <Link to="/" className="flex items-center gap-2 opacity-80 hover:opacity-100 transition-opacity">
            {theme?.logo_url ? (
              <img src={theme.logo_url} alt="Logo" className="w-8 h-8 rounded-lg object-cover" />
            ) : (
              <img src={logo} alt="MDistro Link" className="w-8 h-8 rounded-lg" />
            )}
            <span className="font-display font-semibold text-sm tracking-tight" style={{ color: theme?.text_color }}>MDistro Link</span>
          </Link>

          <div className="flex gap-1">
            <Button variant="ghost" size="icon" aria-label="Show QR code" onClick={() => setShowQR(!showQR)}>
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
                <path d="M3 11h8V3H3v8zm2-6h4v4H5V5zm8-2v8h8V3h-8zm6 6h-4V5h4v4zM3 21h8v-8H3v8zm2-6h4v4H5v-4zm13 2h-2v4h2v-4zm2-2h-2v2h2v-2zm2 0h-2v2h2v-2zm0 4h-2v2h2v-2zm-4 2h-2v2h2v-2zm-4 0h-2v2h2v-2zm4-6h2v2h-2v-2zm-4 0h2v2h-2v-2z"/>
              </svg>
            </Button>
            <Button variant="ghost" size="icon" aria-label="Share" onClick={handleShare}>
              <Share2 className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Copy link" onClick={handleCopyLink}>
              {copied ? <Check className="w-5 h-5 text-primary" /> : <Copy className="w-5 h-5" />}
            </Button>
          </div>
        </header>

        {/* QR Code popover */}
        {showQR && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="absolute top-16 right-3 sm:right-5 z-40 rounded-2xl border border-border/50 bg-card/80 backdrop-blur-xl p-4 shadow-[var(--shadow-xl)]"
          >
            <QRCodeSVG value={shareableUrl} size={150} bgColor="transparent" fgColor="currentColor" level="H" />
            <p className="text-xs text-center text-muted-foreground mt-2">Scan to open</p>
          </motion.div>
        )}

        {/* Main Content */}
        <main className="flex-1 px-4 py-6 sm:py-9">
          <div className="mdistro-fanlink-layout mx-auto w-full max-w-md flex flex-col gap-6">
            {/* ── Left: release identity ── */}
            <motion.div
              className="mdistro-fanlink-identity text-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ease: [0.16, 1, 0.3, 1], duration: 0.6 }}
            >
              <motion.div
                className="mdistro-fanlink-artwork-wrap relative mb-6 sm:mb-8 inline-block"
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.08, ease: [0.16, 1, 0.3, 1], duration: 0.7 }}
              >
                <div className="absolute -inset-6 bg-gradient-to-br from-primary/40 via-accent/30 to-transparent blur-3xl rounded-full opacity-60" aria-hidden />
                <img
                  src={fanlink.artwork_url || demoArtwork}
                  alt={`${fanlink.title} artwork`}

                  className="mdistro-fanlink-artwork relative w-[min(76vw,300px)] h-[min(76vw,300px)] sm:w-80 sm:h-80 mx-auto rounded-[1.35rem] object-cover shadow-2xl ring-1 ring-white/15"
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18 }}
              >
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 mb-3">
                  {fanlink.release_type && (
                    <span className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">
                      {fanlink.release_type}
                    </span>
                  )}
                  {isRelease && (fanlink.total_tracks || tracklist.length) > 0 && (
                    <span className="inline-flex items-center rounded-full border border-border/50 bg-background/40 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                      {fanlink.total_tracks || tracklist.length} tracks
                    </span>
                  )}
                </div>
                <p className="mdistro-eyebrow mb-3">OFFICIAL MUSIC LINK</p>
                <h1 className="mdistro-release-title font-display text-[2rem] sm:text-[2.35rem] font-bold leading-[1.02] tracking-tight text-balance mb-2">
                  {fanlink.title}
                </h1>
                <p className="text-lg text-muted-foreground">{fanlink.artist}</p>
                {fanlink.release_date && (
                  <p className="text-sm text-muted-foreground/70 mt-1">Out {fanlink.release_date}</p>
                )}
              </motion.div>
            </motion.div>

            {/* ── Right: actions ── */}
            <div className="w-full">


              {/* Fan Contact Form */}
              {showContactForm && !contactSubmitted && (
                <FanContactForm
                  linkId={fanlink.id}
                  collectEmail={fanlink.collect_email ?? false}
                  collectPhone={fanlink.collect_phone ?? false}
                  requireContact={fanlink.require_contact ?? false}
                  onContinue={() => {
                    setContactSubmitted(true);
                    setShowContactForm(false);
                  }}
                  artistName={fanlink.artist}
                  themeColors={{
                    buttonColor: theme?.button_color,
                    textColor: theme?.text_color,
                    buttonTextColor: theme?.button_color ? getContrastColor(theme.button_color) : undefined,
                  }}
                />
              )}

              {/* Platform Links */}
              {(!showContactForm || contactSubmitted) && (
                <motion.div
                  className="mdistro-platform-panel rounded-[1.75rem] border border-white/10 bg-card/35 backdrop-blur-2xl p-3.5 sm:p-5 shadow-2xl"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="mdistro-platform-heading mb-5 px-1">
                    <p className="mdistro-eyebrow mb-2">YOUR MUSIC, YOUR PLATFORM</p>
                    <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">Listen everywhere</h2>
                    <p className="text-sm text-muted-foreground mt-1">Choose where you want to listen.</p>
                  </div>

                  {presaveLinks.length > 0 && (
                    <div className="mb-5 space-y-2.5">
                      <div className="px-1">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">COMING SOON</p>
                        <h3 className="mt-1 text-base font-semibold">Pre-Save &amp; Pre-Add</h3>
                        <p className="mt-1 text-xs text-muted-foreground">Save this release on your preferred music platforms before it drops.</p>
                      </div>
                      {presaveLinks.map((link, index) => {
                        const config = platformConfig[link.platform_name] || {
                          icon: <Music2 className="w-6 h-6" />,
                          color: "#888",
                        };
                        const actionLabel =
                          link.action_type === "presave" ? "PRE-SAVE" :
                          link.action_type === "preadd" ? "PRE-ADD" :
                          link.action_type === "notify" ? "NOTIFY" : "OPEN";
                        return (
                          <motion.a
                            key={link.id}
                            href={link.platform_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => handlePlatformClick(link.platform_name)}
                            className="mdistro-platform-link group relative flex min-h-12 items-center gap-3 rounded-full border border-black/5 bg-white px-4 py-2.5 text-black overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 + index * 0.045, ease: [0.16, 1, 0.3, 1] }}
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.985 }}
                            style={{
                              backgroundColor: theme?.button_color || "#ffffff",
                              color: theme?.button_color ? getContrastColor(theme.button_color) : "#000000",
                            }}
                          >
                            <span
                              className="relative w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                              style={{ color: config.color, backgroundColor: `${config.color}1F` }}
                            >
                              {config.icon}
                            </span>
                            <span className="relative flex-1 min-w-0 text-left">
                              <span className="block font-semibold text-sm truncate text-black">
                                {formatPlatformName(link.platform_name)}
                              </span>
                              <span className="block text-[10px] text-black/45 mt-0.5">
                                {actionLabel === "PRE-ADD" ? "Add to your library before release" : "Save before release"}
                              </span>
                            </span>
                            <span className="mdistro-platform-action relative inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider opacity-70 group-hover:opacity-100 transition-opacity">
                              <span className="hidden sm:inline text-black/60">{actionLabel}</span>
                              <ExternalLink className="w-4 h-4" />
                            </span>
                          </motion.a>
                        );
                      })}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {platformLinks.length > 0 ? (
                      platformLinks.map((link, index) => {
                        const config = platformConfig[link.platform_name] || {
                          icon: <Music2 className="w-6 h-6" />,
                          color: "#888",
                        };

                        return (
                          <motion.a
                            key={link.id}
                            href={link.platform_url}
                            onClick={(event) => {
                              event.preventDefault();
                              handlePlatformClick(link.platform_name);
                              window.fbq?.("track", "Lead", { platform: link.platform_name, content_name: fanlink.title });
                              window.gtag?.("event", "generate_lead", { platform: link.platform_name, content_name: fanlink.title });
                              trackTikTokFanlinkEvent("ClickButton", { content_id: fanlink.id, content_name: fanlink.title, platform: link.platform_name });
                              openPlatformLink(link.platform_name, link.platform_url);
                            }}
                            className="mdistro-platform-link group relative flex min-h-12 items-center gap-3 rounded-full border border-black/5 bg-white px-4 py-2.5 text-black overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.28 + index * 0.045, ease: [0.16, 1, 0.3, 1] }}
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.985 }}
                            style={{
                              backgroundColor: theme?.button_color || "#ffffff",
                              color: theme?.button_color ? getContrastColor(theme.button_color) : "#000000",
                            }}
                          >
                            {/* brand wash */}
                            <span
                              className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                              style={{ background: `linear-gradient(90deg, ${config.color}22, transparent 70%)` }}
                              aria-hidden
                            />
                            <span
                              className="relative w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-105"
                              style={{ color: config.color, backgroundColor: `${config.color}1F` }}
                            >
                              {config.icon}
                            </span>
                            <span className="relative flex-1 min-w-0 text-left">
                              <span className="block font-semibold text-sm truncate text-black">
                                {formatPlatformName(link.platform_name)}
                              </span>
                              <span className="block text-[10px] text-black/45 mt-0.5">
                                {isRelease ? "Open full release" : "Play now"}
                              </span>
                            </span>
                            <span className="mdistro-platform-action relative inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider opacity-70 group-hover:opacity-100 transition-opacity">
                              <span className="hidden sm:inline text-black/60">PLAY</span>
                              <ExternalLink className="w-4 h-4" />
                            </span>
                          </motion.a>
                        );
                      })
                    ) : (
                      <div className="rounded-2xl border border-dashed border-border/50 p-8 text-center">
                        <Music2 className="w-8 h-8 mx-auto text-muted-foreground mb-3" />
                        <p className="text-sm text-muted-foreground">No streaming links available yet.</p>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex gap-2">
                    <Button variant="glass" className="flex-1 h-11" onClick={handleShare}>
                      <Share2 className="w-4 h-4 mr-2" /> Share
                    </Button>
                    <Button variant="ghost" className="flex-1 h-11" onClick={handleCopyLink}>
                      {copied ? <Check className="w-4 h-4 mr-2 text-primary" /> : <Copy className="w-4 h-4 mr-2" />}
                      {copied ? "Copied" : "Copy link"}
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* Tracklist (release links only) */}
              {isRelease && tracklist.length > 0 && (!showContactForm || contactSubmitted) && (
                <motion.div
                  className="mt-5 rounded-[1.75rem] border border-white/10 bg-card/30 backdrop-blur-xl p-4 sm:p-6 shadow-xl"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.34, ease: [0.16, 1, 0.3, 1] }}
                >
                  <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-3 px-1">
                    Tracklist
                  </p>
                  <ol className="divide-y divide-border/30">
                    {tracklist.map((t, i) => (
                      <li key={`${t.track_number ?? i}-${t.title}`} className="flex items-center gap-3 py-2.5">
                        <span className="w-6 text-xs tabular-nums text-muted-foreground text-right">
                          {t.track_number ?? i + 1}
                        </span>
                        <span className="flex-1 min-w-0 truncate text-sm">{t.title}</span>
                        {t.duration_ms ? (
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {Math.floor(t.duration_ms / 60000)}:
                            {String(Math.floor((t.duration_ms % 60000) / 1000)).padStart(2, "0")}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                </motion.div>
              )}

              {/* Lyrics & credits (indexed by search engines) */}
              {(fanlink.lyrics || fanlink.credits) && (!showContactForm || contactSubmitted) && (
                <details className="mt-5 rounded-3xl border border-border/40 bg-card/40 backdrop-blur-xl p-4 sm:p-5 group">
                  <summary className="cursor-pointer text-[10px] uppercase tracking-[0.25em] text-muted-foreground list-none flex justify-between">
                    <span>{fanlink.lyrics ? "Lyrics & Credits" : "Credits"}</span>
                    <span className="group-open:rotate-180 transition-transform">⌄</span>
                  </summary>
                  {fanlink.credits && (
                    <p className="mt-4 text-xs text-muted-foreground whitespace-pre-line">{fanlink.credits}</p>
                  )}
                  {fanlink.lyrics && (
                    <p className="mt-4 text-sm leading-relaxed whitespace-pre-line">{fanlink.lyrics}</p>
                  )}
                </details>
              )}

              {/* More from this artist */}
              {moreFromArtist.length > 0 && (
                <div className="mt-5 rounded-[1.75rem] border border-white/10 bg-card/30 backdrop-blur-xl p-4 sm:p-6">
                  <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-3 px-1">
                    More from {fanlink.artist}
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    {moreFromArtist.map((m) => (
                      <Link key={m.id} to={`/${m.artist_slug}/${m.slug}`} className="min-w-0">
                        <img
                          src={m.artwork_url || demoArtwork}
                          alt={`${m.title} by ${fanlink.artist}`}
                          loading="lazy"
                          className="w-full aspect-square rounded-xl object-cover"
                        />
                        <span className="block mt-1.5 text-xs truncate">{m.title}</span>
                      </Link>
                    ))}
                  </div>
                  <Link to={`/${fanlink.artist_slug}`} className="block mt-3 text-xs text-muted-foreground hover:text-foreground">
                    View artist page →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="p-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <img src={logo} alt="MDistro Link" className="w-4 h-4 rounded" />
            <span>Powered by MDistro Link</span>
          </Link>
        </footer>
      </div>
    </div>
  );
};


export default FanlinkPage;
