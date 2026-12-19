import { z } from "zod";
export const ruleSchema = z.object({
  key: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,63}$/),
  target_link_id: z.string().min(1),
  delay_ms: z
    .number()
    .int()
    .min(0)
    .max(5000)
    .refine((n) => n % 1000 === 0),
  enabled: z.boolean(),
  utm_campaign: z.string().max(255).optional(),
});
export const configSchema = z.object({
  version: z.literal(1),
  mode: z.enum(["standard", "smart", "campaign"]),
  target_link_id: z.string().optional(),
  delay_ms: z
    .number()
    .int()
    .min(0)
    .max(5000)
    .refine((n) => n % 1000 === 0),
  rules: z.array(ruleSchema).max(20),
});
export type RedirectConfig = z.infer<typeof configSchema>;
export type RedirectLink = {
  id: string;
  platform_name: string;
  platform_url: string;
  is_active?: boolean;
};
export const standardConfig = (): RedirectConfig => ({
  version: 1,
  mode: "standard",
  delay_ms: 1000,
  rules: [],
});
export function parseRedirectConfig(value: unknown): RedirectConfig {
  const r = configSchema.safeParse(value);
  return r.success ? r.data : standardConfig();
}
export function validDestination(
  link: RedirectLink,
  contentType = "track",
): boolean {
  try {
    if (
      link.is_active === false ||
      link.platform_url.length > 2048 ||
      /[\s\\]/.test(link.platform_url)
    )
      return false;
    const u = new URL(link.platform_url);
    if (u.protocol !== "https:" || u.username || u.password || u.port)
      return false;
    const h = u.hostname,
      p = u.pathname;
    switch (link.platform_name) {
      case "spotify":
        return (
          h === "open.spotify.com" &&
          (contentType === "track"
            ? /^\/track\/[A-Za-z0-9]{22}\/?$/
            : /^\/(track|album)\/[A-Za-z0-9]{22}\/?$/
          ).test(p)
        );
      case "apple_music":
        return (
          h === "music.apple.com" && /^\/[a-zA-Z]{2}\/(album|song)\//.test(p)
        );
      case "youtube":
        return (
          [
            "www.youtube.com",
            "youtube.com",
            "music.youtube.com",
            "youtu.be",
          ].includes(h) &&
          (["/watch", "/playlist"].includes(p) ||
            (h === "youtu.be" && p.length > 1))
        );
      case "deezer":
        return (
          ["www.deezer.com", "deezer.com"].includes(h) &&
          /^\/([a-z]{2}\/)?(track|album)\/\d+/.test(p)
        );
      case "audiomack":
        return h === "audiomack.com" && /^\/[^/]+\/(song|album)\/[^/]+/.test(p);
      case "boomplay":
        return (
          ["www.boomplay.com", "boomplay.com"].includes(h) &&
          /^\/(songs|albums)\/\d+/.test(p)
        );
      case "tidal":
        return (
          ["tidal.com", "www.tidal.com", "listen.tidal.com"].includes(h) &&
          /^\/(browse\/)?(track|album)\/\d+/.test(p)
        );
      case "amazon":
        return (
          ["music.amazon.com", "music.amazon.co.uk"].includes(h) &&
          /^\/(albums|tracks)\//.test(p)
        );
      case "soundcloud":
        return (
          ["soundcloud.com", "www.soundcloud.com"].includes(h) &&
          /^\/[^/]+\/[^/]+/.test(p) &&
          !/^\/(search|discover)\//.test(p)
        );
      case "shazam":
        return (
          ["www.shazam.com", "shazam.com"].includes(h) &&
          /^\/([a-z]{2}(-[A-Z]{2})?\/)?(song|track)\//.test(p)
        );
      default:
        return false;
    }
  } catch {
    return false;
  }
}
export function configError(
  config: RedirectConfig,
  links: RedirectLink[],
  contentType = "track",
  requireContact = false,
): string | null {
  if (!configSchema.safeParse(config).success)
    return "Check destination settings and delay.";
  if (config.mode !== "standard" && requireContact)
    return "Disable required contact collection before enabling redirects.";
  const keys = config.rules.map((r) => r.key),
    utms = config.rules.map((r) => r.utm_campaign).filter(Boolean);
  if (new Set(keys).size !== keys.length || new Set(utms).size !== utms.length)
    return "Campaign keys and campaign names must be unique.";
  const ids =
    config.mode === "smart"
      ? [config.target_link_id]
      : config.mode === "campaign"
        ? config.rules.filter((r) => r.enabled).map((r) => r.target_link_id)
        : [];
  if (
    ids.some(
      (id) =>
        !links.some((l) => l.id === id && validDestination(l, contentType)),
    )
  )
    return "Choose a valid active destination from this fanlink’s platform links.";
  return null;
}
export function resolveRedirect(
  value: unknown,
  links: RedirectLink[],
  search: string,
  contentType = "track",
  requireContact = false,
) {
  const c = parseRedirectConfig(value);
  if (
    c.mode === "standard" ||
    configError(c, links, contentType, requireContact)
  )
    return null;
  const q = new URLSearchParams(search);
  let id = c.target_link_id,
    delay = c.delay_ms,
    key: string | undefined;
  if (c.mode === "campaign") {
    let rules = c.rules.filter((r) => r.enabled);
    if (q.has("md_campaign")) {
      if (q.getAll("md_campaign").length !== 1) return null;
      rules = rules.filter((r) => r.key === q.get("md_campaign"));
    } else {
      if (q.getAll("utm_campaign").length !== 1) return null;
      rules = rules.filter(
        (r) => r.utm_campaign && r.utm_campaign === q.get("utm_campaign"),
      );
    }
    if (rules.length !== 1) return null;
    const r = rules[0];
    id = r.target_link_id;
    delay = r.delay_ms;
    key = r.key;
  }
  const link = links.find(
    (l) => l.id === id && validDestination(l, contentType),
  );
  return link ? { link, delay_ms: delay, mode: c.mode, rule_key: key } : null;
}
const ordinaryKeys = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "utm_campaign_id",
  "campaign_id",
  "campaign_name",
  "utm_adgroup_id",
  "adgroup_id",
  "utm_adgroup",
  "adgroup_name",
  "utm_ad_id",
  "ad_id",
  "utm_ad",
  "ad_name",
];
const advertisingKeys = ["fbclid", "ttclid", "gclid", "msclkid"];
export function captureAttribution(
  search: string,
  marketing = false,
): Record<string, string> {
  const q = new URLSearchParams(search),
    result: Record<string, string> = {};
  for (const k of [...ordinaryKeys, ...(marketing ? advertisingKeys : [])]) {
    const v = q.get(k);
    if (v && q.getAll(k).length === 1 && v.length <= 1000) result[k] = v;
  }
  return result;
}
export function forwardAttribution(
  destination: string,
  search: string,
  marketing = false,
): string {
  const u = new URL(destination);
  for (const [k, v] of Object.entries(captureAttribution(search, marketing)))
    u.searchParams.set(k, v);
  return u.href;
}

export function redirectConfirmation(
  config: RedirectConfig,
  links: RedirectLink[],
  contact = false,
) {
  const ids = new Set([
    config.target_link_id,
    ...config.rules.filter((r) => r.enabled).map((r) => r.target_link_id),
  ]);
  return JSON.stringify([
    config,
    links
      .filter((l) => ids.has(l.id))
      .map((l) => [l.id, l.platform_name, l.platform_url, l.is_active])
      .sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
    contact,
  ]);
}
