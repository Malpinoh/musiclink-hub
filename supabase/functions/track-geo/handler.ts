export const attributionKeys = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
  "ttclid",
  "gclid",
  "msclkid",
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
  "navigation_kind",
  "redirect_mode",
  "rule_key",
]);
export function sanitizeAttribution(value: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (value && typeof value === "object" && !Array.isArray(value))
    for (const [k, v] of Object.entries(value))
      if (attributionKeys.has(k) && typeof v === "string" && v.length <= 1000)
        out[k] = v;
  if (
    out.navigation_kind &&
    !["page_view", "manual_click", "auto_redirect"].includes(
      out.navigation_kind,
    )
  )
    delete out.navigation_kind;
  return out;
}
/** Public analytics are untrusted observations, not authorization or confirmed listening. */
export async function recordFanlinkClick(
  body: any,
  db: any,
  geo: { ip: string | null; country: string | null; city: string | null },
) {
  if (typeof body.id !== "string" || !/^[0-9a-f-]{36}$/i.test(body.id))
    return { status: 400, error: "Invalid fanlink." };
  if (
    body.tracking_event_id &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      body.tracking_event_id,
    )
  )
    return { status: 400, error: "Invalid event identifier." };
  const { data: f, error: fe } = await db
    .from("fanlinks")
    .select("id,content_type,is_published,expires_at")
    .eq("id", body.id)
    .maybeSingle();
  if (fe) return { status: 503, error: "Tracking is temporarily unavailable." };
  if (
    !f ||
    !f.is_published ||
    (f.expires_at && Date.parse(f.expires_at) <= Date.now())
  )
    return { status: 404, error: "Fanlink is unavailable." };
  if (body.platform_name) {
    const { data: links, error } = await db
      .from("platform_links")
      .select("id")
      .eq("fanlink_id", f.id)
      .eq("platform_name", body.platform_name)
      .eq("is_active", true)
      .limit(1);
    if (error)
      return { status: 503, error: "Tracking is temporarily unavailable." };
    if (!links?.length)
      return { status: 400, error: "Platform is unavailable." };
  }
  const legacy = body.tiktok_attribution || {};
  const aliases = {
    ttclid: legacy.ttclid,
    utm_campaign_id: legacy.campaignId,
    utm_campaign: legacy.campaignName,
    utm_adgroup_id: legacy.adgroupId,
    utm_adgroup: legacy.adgroupName,
    utm_ad_id: legacy.adId,
    utm_ad: legacy.adName,
    utm_source: legacy.source,
    utm_medium: legacy.medium,
    utm_content: legacy.content,
    utm_term: legacy.term,
  };
  const attribution = sanitizeAttribution({
    ...aliases,
    ...sanitizeAttribution(body.attribution),
  });
  attribution.navigation_kind = body.platform_name
    ? attribution.navigation_kind === "auto_redirect"
      ? "auto_redirect"
      : "manual_click"
    : "page_view";
  const { error } = await db
    .from("clicks")
    .insert({
      fanlink_id: f.id,
      platform_name: body.platform_name || null,
      content_type: f.content_type === "release" ? "release" : "track",
      user_agent:
        typeof body.user_agent === "string"
          ? body.user_agent.slice(0, 1000)
          : null,
      device_type: body.device_type === "mobile" ? "mobile" : "desktop",
      ip_address: geo.ip,
      country: geo.country,
      city: geo.city,
      attribution,
      tracking_event_id: body.tracking_event_id || null,
    });
  if (error && error.code !== "23505") {
    console.error("Fanlink tracking write failed", { code: error.code });
    return { status: 503, error: "Tracking is temporarily unavailable." };
  }
  return { status: 200, success: true };
}
