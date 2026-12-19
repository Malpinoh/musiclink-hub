import { useEffect, useRef, useState } from "react";
import {
  resolveRedirect,
  forwardAttribution,
  RedirectLink,
} from "@/lib/fanlinkRedirect";
import { hasConsent } from "@/lib/consent";
import { openPlatformLink } from "@/lib/platformNavigation";
import {
  trackFanlinkNavigation,
  trackFanlinkTapPixels,
} from "@/lib/fanlinkTracking";
export function useFanlinkRedirect(
  fanlink: {
    id: string;
    title?: string;
    redirect_config?: unknown;
    content_type?: string | null;
    require_contact?: boolean | null;
    is_published?: boolean | null;
    expires_at?: string | null;
  } | null,
  links: RedirectLink[],
  ready: boolean,
  pageView: React.MutableRefObject<Promise<unknown> | null>,
  search: string,
) {
  const [cancelled, setCancelled] = useState(false),
    [attempted, setAttempted] = useState(false);
  const once = useRef(false);
  const stopped = useRef(false);
  const eventId = useRef(crypto.randomUUID());
  const manualId = useRef(crypto.randomUUID());
  const activeSignature = useRef("");
  const manualRecorded = useRef(false);
  const eligible =
    fanlink &&
    fanlink.is_published !== false &&
    (!fanlink.expires_at || Date.parse(fanlink.expires_at) > Date.now());
  const resolved =
    eligible && ready
      ? resolveRedirect(
          fanlink.redirect_config,
          links,
          search,
          fanlink.content_type || "track",
          !!fanlink.require_contact,
        )
      : null;
  const signature = fanlink?.id + ":" + search;
  activeSignature.current = signature;
  useEffect(() => {
    setCancelled(false);
    setAttempted(false);
    once.current = false;
    stopped.current = false;
    eventId.current = crypto.randomUUID();
    manualId.current = crypto.randomUUID();
    manualRecorded.current = false;
    return () => {
      stopped.current = true;
    };
  }, [signature]);
  const current = useRef(resolved);
  current.current = resolved;
  const proceed = async (automatic = true) => {
    const r = current.current;
    if (!fanlink || !r || stopped.current || (automatic && once.current))
      return;
    once.current = true;
    if (!automatic && !manualRecorded.current) {
      manualRecorded.current = true;
      trackFanlinkTapPixels(fanlink, r.link.platform_name);
    }
    try {
      window.history.replaceState(
        { ...window.history.state, mdistroRedirectAttempt: signature },
        "",
      );
    } catch {
      /* history unavailable */
    }
    try {
      sessionStorage.setItem(
        `mdistro_redirect:${signature}`,
        String(Date.now()),
      );
    } catch {
      /* private browser */
    }
    const tracking = trackFanlinkNavigation(
      fanlink,
      r.link.platform_name,
      automatic ? "auto_redirect" : "manual_click",
      {
        redirect_mode: r.mode,
        ...(r.rule_key ? { rule_key: r.rule_key } : {}),
      },
      automatic ? eventId.current : manualId.current,
    );
    await Promise.race([
      Promise.allSettled([pageView.current, tracking]),
      new Promise((resolve) => window.setTimeout(resolve, 800)),
    ]);
    if (stopped.current || activeSignature.current !== signature) return;
    setAttempted(true);
    openPlatformLink(
      r.link.platform_name,
      forwardAttribution(r.link.platform_url, search, hasConsent("marketing")),
      automatic,
    );
  };
  const proceedRef = useRef(proceed);
  proceedRef.current = proceed;
  useEffect(() => {
    if (!resolved || cancelled) return;
    window.dispatchEvent(new Event("mdistro:public-redirect-ready"));
    if (window.history.state?.mdistroRedirectAttempt === signature) {
      setCancelled(true);
      return;
    }
    try {
      const prev = Number(
        sessionStorage.getItem(`mdistro_redirect:${signature}`),
      );
      if (prev && Date.now() - prev < 15000) {
        setCancelled(true);
        return;
      }
    } catch {
      /* storage unavailable */
    }
    const timer = window.setTimeout(
      () => void proceedRef.current(),
      resolved.delay_ms,
    );
    return () => window.clearTimeout(timer);
  }, [signature, resolved?.link.id, resolved?.delay_ms, cancelled]);
  return {
    resolved: cancelled ? null : resolved,
    attempted,
    cancel: () => {
      stopped.current = true;
      once.current = true;
      try {
        window.history.replaceState(
          { ...window.history.state, mdistroRedirectAttempt: signature },
          "",
        );
      } catch {}
      setCancelled(true);
    },
    proceed: () => void proceedRef.current(false),
  };
}
