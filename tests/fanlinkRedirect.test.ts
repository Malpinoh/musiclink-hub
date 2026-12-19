import { describe, test, expect } from "bun:test";
import {
  standardConfig,
  resolveRedirect,
  validDestination,
  forwardAttribution,
  captureAttribution,
  configError,
} from "../src/lib/fanlinkRedirect";
const track = "https://open.spotify.com/track/2L84KOqCyVp4RljQnMH4CW";
const link = {
  id: "saved",
  platform_name: "spotify",
  platform_url: track,
  is_active: true,
};
const smart = {
  ...standardConfig(),
  mode: "smart" as const,
  target_link_id: "saved",
};
describe("fanlink redirect rules", () => {
  test("Standard preserves platform choices", () =>
    expect(
      resolveRedirect(standardConfig(), [link], "?md_campaign=x"),
    ).toBeNull());
  test("Smart selects exact existing track, not ISRC or arbitrary URL", () => {
    expect(
      resolveRedirect(smart, [link], "?url=https://evil.test")?.link
        .platform_url,
    ).toBe(track);
    expect(resolveRedirect(smart, [], "")).toBeNull();
  });
  test("rejects album, search, wrong host, credentials, local and non-HTTPS track destinations", () => {
    for (const url of [
      "https://open.spotify.com/album/2L84KOqCyVp4RljQnMH4CW",
      "https://open.spotify.com/search/mapami",
      "https://open.spotify.com.evil.test/track/2L84KOqCyVp4RljQnMH4CW",
      "https://user:pass@open.spotify.com/track/2L84KOqCyVp4RljQnMH4CW",
      "http://open.spotify.com/track/2L84KOqCyVp4RljQnMH4CW",
      "https://localhost/track/a",
      "QZNJZ2686792",
      "https://md.malpinohdistro.com.ng/ade-s-kay/mapami",
    ])
      expect(validDestination({ ...link, platform_url: url })).toBe(false);
  });
  test("disabled/missing destinations and required contact block routing", () => {
    expect(
      resolveRedirect(smart, [{ ...link, is_active: false }], ""),
    ).toBeNull();
    expect(configError(smart, [link], "track", true)).toContain(
      "required contact",
    );
  });
  const campaign = {
    ...standardConfig(),
    mode: "campaign" as const,
    rules: [
      {
        key: "promo",
        target_link_id: "saved",
        delay_ms: 2000,
        enabled: true,
        utm_campaign: "launch",
      },
    ],
  };
  test("only configured campaign key or exact UTM can override Standard", () => {
    expect(resolveRedirect(campaign, [link], "")).toBeNull();
    expect(
      resolveRedirect(campaign, [link], "?md_campaign=promo")?.delay_ms,
    ).toBe(2000);
    expect(
      resolveRedirect(campaign, [link], "?utm_campaign=launch")?.rule_key,
    ).toBe("promo");
  });
  test("invalid, duplicated, ambiguous or disabled selectors never redirect", () => {
    for (const q of [
      "?md_campaign=unknown&utm_campaign=launch",
      "?md_campaign=promo&md_campaign=promo",
      "?utm_campaign=launch&utm_campaign=launch",
      "?redirect=" + encodeURIComponent(track),
    ])
      expect(resolveRedirect(campaign, [link], q)).toBeNull();
    expect(
      resolveRedirect(
        { ...campaign, rules: [{ ...campaign.rules[0], enabled: false }] },
        [link],
        "?md_campaign=promo",
      ),
    ).toBeNull();
    expect(
      configError(
        { ...campaign, rules: [campaign.rules[0], campaign.rules[0]] },
        [link],
      ),
    ).toContain("unique");
  });
  test("delay bounds and corrupt config fall back to Standard", () => {
    for (const delay_ms of [-1, 500, 6000])
      expect(resolveRedirect({ ...smart, delay_ms }, [link], "")).toBeNull();
    expect(resolveRedirect({ mode: "smart" }, [link], "")).toBeNull();
  });
  test("safe query forwarding preserves exact path, original query and fragment", () => {
    const u = new URL(
      forwardAttribution(
        track + "?si=original&utm_source=old#music",
        "?utm_source=tiktok&fbclid=f&ttclid=t&md_campaign=promo&url=https://evil.test&email=a@b.test",
        true,
      ),
    );
    expect(u.pathname).toBe("/track/2L84KOqCyVp4RljQnMH4CW");
    expect(u.searchParams.get("si")).toBe("original");
    expect(u.searchParams.get("utm_source")).toBe("tiktok");
    expect(u.searchParams.get("ttclid")).toBe("t");
    expect(u.searchParams.has("md_campaign")).toBe(false);
    expect(u.searchParams.has("email")).toBe(false);
    expect(u.hash).toBe("#music");
  });
  test("advertising refusal blocks identifier capture/forwarding, not ordinary UTM", () =>
    expect(
      captureAttribution("?utm_source=tiktok&ttclid=t&fbclid=f", false),
    ).toEqual({ utm_source: "tiktok" }));
  test("oversized or repeated attribution is not forwarded", () =>
    expect(
      captureAttribution(
        "?utm_source=a&utm_source=b&utm_term=" + "x".repeat(1001),
        true,
      ),
    ).toEqual({}));
});
