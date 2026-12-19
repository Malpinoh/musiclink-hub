import { test, expect } from "bun:test";
import {
  sanitizeAttribution,
  recordFanlinkClick,
} from "../supabase/functions/track-geo/handler";
function fakeDb({
  published = true,
  available = true,
  code = null as string | null,
} = {}) {
  const rows: any[] = [];
  return {
    rows,
    from(table: string) {
      const chain: any = {
        select: () => chain,
        eq: () => chain,
        limit: async () => ({
          data: available ? [{ id: "link" }] : [],
          error: null,
        }),
        maybeSingle: async () => ({
          data: published
            ? {
                id: "d7808777-2d6c-453a-809a-20316b075554",
                is_published: true,
                content_type: "track",
              }
            : null,
          error: null,
        }),
        insert: async (row: any) => {
          rows.push(row);
          return { error: code ? { code } : null };
        },
      };
      return chain;
    },
  };
}
const body = {
  id: "d7808777-2d6c-453a-809a-20316b075554",
  platform_name: "spotify",
  tracking_event_id: "631986e6-0651-4927-83bc-ea08173f1908",
  attribution: {
    navigation_kind: "auto_redirect",
    utm_source: "tiktok",
    rule_key: "promo",
  },
};
const geo = { ip: null, country: null, city: null };
test("stores automatic navigation separately and preserves attribution/event ID", async () => {
  const db = fakeDb();
  expect((await recordFanlinkClick(body, db, geo)).status).toBe(200);
  expect(db.rows[0].attribution.navigation_kind).toBe("auto_redirect");
  expect(db.rows[0].tracking_event_id).toBe(body.tracking_event_id);
  expect(db.rows[0].attribution.utm_source).toBe("tiktok");
});
test("repeated event is accepted without retry duplication error", async () =>
  expect(
    (await recordFanlinkClick(body, fakeDb({ code: "23505" }), geo)).status,
  ).toBe(200));
test("database errors use safe retryable message", async () =>
  expect(
    (await recordFanlinkClick(body, fakeDb({ code: "42P01" }), geo)).error,
  ).toBe("Tracking is temporarily unavailable."));
test("unpublished fanlink or unavailable platform never inserts", async () => {
  for (const db of [
    fakeDb({ published: false }),
    fakeDb({ available: false }),
  ]) {
    expect((await recordFanlinkClick(body, db, geo)).status).not.toBe(200);
    expect(db.rows.length).toBe(0);
  }
});
test("page views and historical manual clicks keep semantics", async () => {
  const db = fakeDb();
  await recordFanlinkClick({ ...body, platform_name: null }, db, geo);
  await recordFanlinkClick({ ...body, attribution: {} }, db, geo);
  expect(db.rows[0].attribution.navigation_kind).toBe("page_view");
  expect(db.rows[1].attribution.navigation_kind).toBe("manual_click");
});
test("strips unsafe attribution and preserves only bounded allowed fields", () =>
  expect(
    sanitizeAttribution({
      utm_campaign: "launch",
      email: "private",
      url: "https://evil.test",
      ttclid: "x".repeat(1001),
    }),
  ).toEqual({ utm_campaign: "launch" }));
test("rejects invalid event identifiers", async () =>
  expect(
    (
      await recordFanlinkClick(
        { ...body, tracking_event_id: "bad" },
        fakeDb(),
        geo,
      )
    ).status,
  ).toBe(400));

test('failed HTTP tracking falls back once and successful tracking never duplicates', async () => {
  const { mock } = await import('bun:test');
  mock.module('../src/integrations/supabase/client', () => ({supabase:{}}));
  const { sendWithFallback } = await import('../src/lib/fanlinkTracking');
  let fallbacks=0;
  expect(await sendWithFallback(async()=>({ok:false}),async()=>{fallbacks++;})).toBe(true);
  expect(fallbacks).toBe(1);
  expect(await sendWithFallback(async()=>({ok:true}),async()=>{fallbacks++;})).toBe(true);
  expect(fallbacks).toBe(1);
  expect(await sendWithFallback(async()=>{throw new Error('offline');},async()=>{throw new Error('offline');})).toBe(false);
});
