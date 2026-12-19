import { trackTikTokFanlinkEvent } from "@/components/RetargetingPixels";
import { supabase } from "@/integrations/supabase/client";
import { hasConsent } from "./consent";
import { captureAttribution } from "./fanlinkRedirect";
export async function sendWithFallback(
  send: () => Promise<{ ok: boolean }>,
  fallback: () => Promise<unknown>,
) {
  try {
    const r = await send();
    if (!r.ok) throw new Error("Tracking rejected");
    return true;
  } catch {
    try {
      await fallback();
      return true;
    } catch {
      return false;
    }
  }
}
export function trackFanlinkNavigation(
  fanlink: { id: string; content_type?: string | null },
  platform: string | null,
  kind = "page_view",
  extra: Record<string, string> = {},
  eventId = crypto.randomUUID(),
) {
  const attribution = {
    ...captureAttribution(window.location.search, hasConsent("marketing")),
    ...extra,
    navigation_kind: kind,
  };
  const payload = {
    type: "click",
    id: fanlink.id,
    platform_name: platform,
    content_type: fanlink.content_type || "track",
    user_agent: navigator.userAgent,
    device_type: /mobile/i.test(navigator.userAgent) ? "mobile" : "desktop",
    attribution,
    tracking_event_id: eventId,
  };
  return sendWithFallback(
    () =>
      fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/track-geo`, {
        method: "POST",
        keepalive: true,
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify(payload),
      }),
    async () => {
      const { error } = await supabase
        .from("clicks")
        .insert({
          fanlink_id: fanlink.id,
          platform_name: platform,
          content_type: payload.content_type,
          user_agent: payload.user_agent,
          device_type: payload.device_type,
          attribution,
          tracking_event_id: eventId,
        });
      if (error && error.code !== "23505")
        throw new Error("Tracking unavailable");
    },
  );
}

export function trackFanlinkTapPixels(
  fanlink: { id: string; title?: string },
  platform: string,
) {
  if (hasConsent("marketing"))
    window.fbq?.("track", "Lead", { platform, content_name: fanlink.title });
  if (hasConsent("analytics"))
    window.gtag?.("event", "generate_lead", {
      platform,
      content_name: fanlink.title,
    });
  trackTikTokFanlinkEvent("ClickButton", {
    content_id: fanlink.id,
    content_name: fanlink.title,
    platform,
  });
}
