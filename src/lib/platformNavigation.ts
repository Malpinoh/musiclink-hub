/** Custom schemes require a user gesture. Automatic navigation always keeps HTTPS. */
export function openPlatformLink(
  platform: string,
  url: string,
  automatic = false,
) {
  if (automatic) {
    window.location.replace(url);
    return;
  }
  let appUrl: string | undefined;
  try {
    const u = new URL(url);
    if (
      /android/i.test(navigator.userAgent) &&
      platform === "spotify" &&
      u.hostname === "open.spotify.com"
    ) {
      const match = u.pathname.match(
        /^\/(track|album|artist|playlist)\/([A-Za-z0-9]{22})\/?$/,
      );
      if (match) appUrl = `spotify:${match[1]}:${match[2]}`;
    }
  } catch {
    return;
  }
  if (!appUrl) {
    window.location.assign(url);
    return;
  }
  let timer: number;
  const cleanup = () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", hide);
    window.removeEventListener("pagehide", cleanup);
  };
  const hide = () => {
    if (document.visibilityState === "hidden") cleanup();
  };
  document.addEventListener("visibilitychange", hide);
  window.addEventListener("pagehide", cleanup);
  timer = window.setTimeout(() => {
    cleanup();
    window.location.assign(url);
  }, 1200);
  try {
    window.location.assign(appUrl);
  } catch {
    cleanup();
    window.location.assign(url);
  }
}
