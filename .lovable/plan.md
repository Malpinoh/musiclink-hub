# Reusable fanlink redirect settings

## Scope and verified starting point

Use only this project's configured Lovable Cloud backend. Keep the React/Vite website, current public domain `https://md.malpinohdistro.com.ng`, existing project configuration, and public fanlink routes. Do not modify separate backend accounts, native apps, pre-save authorization, or unrelated features.

Source and live-data inspection confirmed:
- `src/pages/CreateFanlink.tsx` creates a fanlink before inserting its platform links; its wizard has Source, Details, Platforms, and Publish steps.
- `src/pages/EditFanlink.tsx` loads the signed-in owner's fanlink and lets them edit, deactivate, add, and delete platform links.
- `src/pages/FanlinkPage.tsx` serves artist/song, ID, release, and track routes. It loads active platform links, records page views, and sends platform-click tracking using keepalive requests before navigation.
- Android Spotify URI handoff with an HTTPS fallback already exists in that page. Other platforms use their configured web URLs.
- Existing fanlink policies allow owners to create/update their own fanlinks and allow public reading of published fanlinks. Platform-link management is also owner-scoped.
- No redirect settings exist among the live fanlink columns. The migration journal has five entries and the live migration history has five applied rows.
- `track-geo` attempts to write TikTok attribution into `public.tiktok_attributions`, but that table does not exist in this project's live database. Core click rows currently have no general attribution field. This must be addressed within the tracking work so redirects do not perpetuate the attribution gap.

## Product behavior

### Standard
Default for every existing and new fanlink. Display the current fanlink design and platform choices unchanged. No automatic navigation. Owners can disable redirects or reset all redirect settings to restore this mode.

### Smart Redirect
Automatically send visitors to one owner-selected active platform link belonging to this fanlink. Display its platform name and exact saved URL before enabling. Choose Immediate or a delay from 1–5 seconds; default to 1 second when enabling.

Immediate means no intentional countdown after the valid destination and essential tracking dispatch are ready; it does not mean bypassing the page-view/tracking setup or waiting indefinitely for advertising scripts.

### Campaign Override
Keep the plain fanlink Standard. Owners create named override rules with an active platform-link destination and delay. Each rule has a unique safe key and an optional exact `utm_campaign` match value. Generate a shareable link such as:

```text
https://md.malpinohdistro.com.ng/ade-s-kay/mapami?md_campaign=spotify-promo&utm_source=tiktok&utm_medium=paid_social&utm_campaign=mapami-launch
```

Only a configured rule can choose the destination. A valid `md_campaign` key takes precedence; without that key, allow a unique owner-configured exact UTM match. Unknown, disabled, malformed, duplicated, or ambiguous selectors fall back to Standard. An explicitly invalid key must not silently activate a different UTM rule.

Never accept `url`, `redirect`, `next`, or other query values as destination URLs. Campaign rules are routing settings, not new marketing-campaign records or pre-save campaigns.

## Owner-facing website settings

Add a shared “Visitor destination” section to the create wizard's Publish step and to the fanlink edit page:
- Three modes with short explanations of what visitors will see.
- Destination selector listing only valid, active links for this fanlink; show the exact URL read-only. Fix/add a missing URL through the existing Platform Links controls.
- Delay control, campaign-rule controls, and a copyable campaign test/share link.
- “Test destination” opens the exact destination in a new tab without creating a fan conversion.
- Owner-only preview shows resolved destination, attribution forwarding, countdown/fallback, and validation messages without automatically redirecting or recording real fan activity. A public preview query must not authorize configuration changes or analytics suppression for arbitrary visitors.
- Confirmation before enabling, changing an enabled destination, or adding an enabled override: name the platform, URL, affected visitors, delay, and any contact-collection conflict. Show success only after saving succeeds.
- “Disable redirects” restores Standard while retaining draft settings. “Reset settings” confirms before clearing destination and campaign rules.
- If required contact collection is enabled, reject enabling an automatic redirect until the owner explicitly changes that setting in the existing controls. Do not silently bypass a required form. Optional contact collection is skipped by automatic routing, with a clear warning before confirmation.

## Technical details

### Additive schema approach

Apply one idempotent additive migration with `lov_database.migration`, not manual DDL, journal edits, or a different backend. It will:
1. Add `fanlinks.redirect_config jsonb NOT NULL` with a versioned Standard default. Store mode, selected platform-link ID, delay, and bounded campaign-rule objects together because they belong to the fanlink and share its existing access rules. Store references, not duplicate destination URLs.
2. Add nullable `clicks.attribution jsonb` for validated UTM fields, approved click identifiers, effective redirect mode/rule, and navigation kind (`manual_click` or `auto_redirect`). Preserve the existing platform-name/null-page-view convention.
3. Add nullable `clicks.tracking_event_id uuid` and a unique partial index for non-null IDs. Use one ID per event across request retries and fallback writes to avoid double-counting. Historical rows remain untouched.
4. Add database validation triggers for redirect-config shape, known modes, safe/unique rule keys, unique UTM match values, rule-count/length limits, delay bounds, required-contact conflicts, and destination membership/activity/URL validity. Cross-row rules belong in triggers, not CHECK constraints.
5. Validate selected URLs as HTTPS, without credentials, local/private hosts, unsafe schemes, or MDistro self/alias destinations; enforce known platform host/path rules. Track fanlinks selecting Spotify must use an actual `open.spotify.com/track/{id}` URL, not an album or search URL. Apply equivalent direct-content validation where applicable to other selected platforms. Existing invalid/non-selected links are not rewritten.
6. On destination deletion, deactivation, or invalid URL changes, disable affected redirect settings/rules safely; do not block normal platform maintenance or leave an enabled dangling target. Public runtime validation remains a second safeguard for races/stale data.

Keep current RLS access intact and do not broaden permissions. Refresh generated database types using the migration workflow. Re-query columns, defaults, validation behavior, and migration history after application. No new configuration table, credentials, or external account is needed.

### Exact application files

| File | Planned change |
| --- | --- |
| `src/pages/CreateFanlink.tsx` | Add shared settings; insert the fanlink as Standard, obtain inserted platform-link IDs, then persist validated confirmed settings. On failure leave a safe Standard fanlink and clearly report what was not saved. |
| `src/pages/EditFanlink.tsx` | Load/edit settings, validate draft platform changes, persist platform changes before final redirect configuration, invalidate/reload saved settings, and support confirmation, disable/reset, test links, and owner preview. |
| `src/components/FanlinkRedirectSettings.tsx` (new) | Shared mode/destination/delay/rule controls and confirmation UI using existing website controls. |
| `src/lib/fanlinkRedirect.ts` (new) | Typed config parsing, destination validation, deterministic campaign matching, safe query forwarding, and destination resolution. |
| `src/hooks/useFanlinkRedirect.ts` (new) | Single navigation lifecycle, countdown/cancel, tracking dispatch, visibility/unmount cleanup, and transient session loop guard. |
| `src/components/FanlinkRedirectFallback.tsx` (new) | Accessible destination screen, announced status, manual continue button, and “Stay and choose a platform” control. |
| `src/pages/FanlinkPage.tsx` | Resolve redirect only from loaded valid config/active links; integrate before unrelated optional fetches delay navigation; preserve Standard rendering and all public route variants. Share navigation/tracking behavior between automatic and manual paths. |
| `src/lib/platformNavigation.ts` (new) | Extract existing safe manual Spotify handoff/fallback; automatic redirects use HTTPS because browsers may block custom schemes without a tap. Preserve destination query parameters in web fallback. |
| `src/lib/fanlinkTracking.ts` (new) | One bounded page-view/outbound dispatch path, stable event IDs, HTTP-error handling, attribution capture, keepalive, and idempotent fallback. |
| `supabase/functions/track-geo/index.ts` | Validate fanlink tracking payloads and published destinations, persist attribution on click rows instead of the missing attribution table, and accept duplicate event IDs without duplicating rows. Retain existing unrelated pre-save handling. Never return secrets or raw internal errors from changed fanlink handling. |
| `src/pages/FanlinkAnalytics.tsx` | Read navigation kind and distinguish automatic redirects from genuine platform taps in the existing analytics presentation without changing historical results. |
| `tests/fanlinkRedirect.test.ts` (new) | Tests for configuration, matching, URL safety, forwarding, reset, and destination invalidation. |
| `tests/fanlinkTracking.test.ts` (new) | Tests for attribution preservation, deduplication, failure/fallback behavior, and automatic-versus-manual semantics. |
| `supabase/functions/track-geo/handler.test.ts` (new) | Isolated tests with injectable data access for changed fanlink validation and persistence; no production writes. |

The migration tool creates the actual next migration file under `drizzle/migrations`; do not preselect or hand-write its journal entry. Generated types are tool-managed. Record the shared redirect/tracking decision in `AGENTS.md` and maintain `roadmap.md` during implementation.

### Tracking and query preservation

Capture attribution from the incoming fanlink URL before any navigation. Preserve `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `fbclid`, `ttclid`, `gclid`, `msclkid`, and the existing campaign/ad-group/ad identifier aliases, with explicit length bounds. Record the validated override key internally. Forward only approved attribution keys, not arbitrary query parameters, personal data, credentials, or redirect selectors.

Keep the destination's original path, query, and fragment; incoming approved attribution keys override same-name attribution values only. Never alter a track ID. Respect the existing consent gates for advertising identifiers and provider calls; declining advertising must not prevent navigation or basic fanlink activity recording.

Dispatch one page view and one destination navigation through existing analytics paths before leaving, using stable IDs and keepalive. Handle non-OK HTTP responses as well as rejected requests. Do not block a fan forever when tracking fails; report failures safely and use bounded fallback. Do not claim guaranteed delivery under browser/network failure.

Keep real manual taps on the existing Meta/GA/TikTok conversion path, with existing consent and TikTok browser/server deduplication. Automatic redirects are explicitly marked automatic and must not fire `ClickButton`, `Lead`, or `generate_lead` as though a fan clicked. Preserve page-view provider calls where permitted. Provider receipt and attribution remain separate verification steps, not inferred from dispatch.

### Fallback, loops, and metadata

- Render “Opening Spotify…” (or the selected platform), the saved destination, a continue button, and a stay/cancel control; announce status accessibly without announcing every countdown tick.
- Use replacement navigation for automatic redirects; clean up timers and visibility listeners. Guard one attempted automatic destination per visit, preventing back/forward or remount loops. A later fresh visit remains eligible.
- Invalid or missing destinations, expired/unpublished fanlinks, disabled rules, or cancelled redirects never start a timer. Fall back to the existing platform choices when appropriate.
- Manual continue may use the already implemented Spotify Android handoff; retain its HTTPS fallback. Do not promise an installed app will open and do not add new native integrations.
- Leave `api/og.ts`, `supabase/functions/_shared/meta.ts`, crawler HTML, canonical fanlink URLs, and hosting rewrites unchanged. Redirects are a human SPA behavior, not crawler redirects. Verify WhatsApp/search previews still show the fanlink's own information, including campaign-query links.

## Mapami configuration

The live individual fanlink exists and is published:
- URL: `https://md.malpinohdistro.com.ng/ade-s-kay/mapami`
- Fanlink ID: `d7808777-2d6c-453a-809a-20316b075554`
- Content type: track; ISRC: `QZNJZ2686792`
- Active Spotify platform-link ID: `631986e6-0651-4927-83bc-ea08173f1908`
- Exact saved destination: `https://open.spotify.com/track/2L84KOqCyVp4RljQnMH4CW`

After implementation and approval, re-read this exact record and platform link. If still active and valid, configure only this fanlink for Smart Redirect to that platform-link ID, with a 1-second delay, using the same persisted settings the owner can subsequently manage on the website. This is a targeted row update, not a hardcoded redirect or migration seed.

The separate “Healer + Mapami” release has UPC `759169250008` and a Spotify album URL. Do not use that URL for Mapami. Healer ISRC `QZW9K2614670` and Mapami ISRC are metadata only, never destination URLs. If Mapami's track URL disappears or becomes invalid before execution, leave it Standard and report the missing URL for the owner to add.

## Build order and acceptance checks

1. Reconfirm live schema and Mapami destination; apply and verify the additive migration.
2. Implement and test shared config validation, rule resolution, attribution forwarding, and tracking persistence.
3. Add create/edit settings, confirmation, test/preview, and reset controls.
4. Integrate public redirect lifecycle and existing manual navigation; distinguish automatic activity in analytics.
5. Test in the running website at desktop and phone sizes: Standard unchanged; Smart Redirect immediate/delayed; campaign match/nonmatch; fallback/cancel; invalid/removed destination; back navigation; denied consent; tracking failure; owner/non-owner permissions; create/save failure; and all public fanlink route variants. Intercept external navigation/tracking for automated tests to avoid real ad conversions.
6. Run focused tests, the supported typecheck/build checks, and inspect the diff. Check crawler metadata separately. Report actual results and any unavailable real-device/provider checks.
7. Deploy the changed `track-geo` function to this project's Lovable Cloud only after checks; release the website through its current Vercel workflow without changing hosting configuration. Activate Mapami only after the compatible website version is live, then verify its saved settings and redirect behavior. Do not claim a Vercel deployment or physical Spotify-app test that was not performed.

No code edits, schema/data changes, deployments, or Mapami activation occur while this plan is awaiting approval.