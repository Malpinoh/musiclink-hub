# Reusable fanlink redirect settings

## Scope and verified findings

Use only this project's configured Lovable Cloud backend. Preserve React/Vite, `https://md.malpinohdistro.com.ng`, the existing Vercel deployment configuration, public routes, and Standard fanlink design. Do not modify separate backend accounts, native apps, or pre-save authorization.

Verified: create/edit/public fanlink pages and owner-scoped access already exist; fanlinks have no redirect settings. The journal and live history each contain five migrations. `track-geo` writes attribution to `public.tiktok_attributions`, which does not exist here; clicks lack a general attribution field. Address this gap without using another backend.

## Product behavior

**Standard:** default for all existing/new fanlinks; current platform-choice page and design remain unchanged. No automatic navigation.

**Smart Redirect:** send all visitors to one owner-selected active platform link belonging to this fanlink. Offer Immediate or 1–5 seconds, defaulting to 1 second when enabling. Immediate still validates and dispatches tracking; it never waits indefinitely for advertising scripts.

**Campaign Override:** plain fanlink remains Standard. Owners create named rules with a unique safe key, an active destination, delay, and optional exact `utm_campaign` match. Generate a shareable link such as:

```text
https://md.malpinohdistro.com.ng/ade-s-kay/mapami?md_campaign=spotify-promo&utm_source=tiktok&utm_medium=paid_social&utm_campaign=mapami-launch
```

A configured `md_campaign` key takes precedence. Without it, a unique configured exact UTM match can activate a rule. Unknown, disabled, duplicated, malformed, or ambiguous selectors fall back to Standard. An explicitly invalid key must not activate a different UTM rule. Never accept a destination from `url`, `redirect`, `next`, or any other query value. Rules are settings, not new campaign records.

## Owner-facing website controls

Add a shared “Visitor destination” section to the create wizard's Publish step and fanlink edit page:
- Three modes with explanations, active valid destination selector, exact saved URL shown read-only, delay, and campaign rules.
- Missing/invalid URLs must be fixed through existing Platform Links controls, never inferred from ISRC.
- “Test destination” opens the exact URL in a new tab without recording a fan conversion; copyable campaign test/share link.
- Owner-only preview shows destination, forwarded attribution, countdown/fallback and errors without automatic navigation or real analytics. Public preview parameters cannot authorize edits or analytics suppression.
- Confirmation before enabling, changing an enabled destination, or adding an enabled rule: platform, exact URL, affected visitors, delay, and contact-collection implications. Show success only after saving succeeds.
- “Disable redirects” restores Standard while retaining draft settings. “Reset settings” confirms before clearing destinations/rules.
- Reject automatic routing when required contact collection is enabled until the owner explicitly changes that existing setting. Optional contact collection is skipped by automatic routing; warn before confirmation. Do not silently change collection settings.

## Technical details

### Additive schema

Apply one idempotent additive migration through `lov_database.migration` in this project's established workflow, never ad hoc DDL or hand-edited journal entries:
1. `fanlinks.redirect_config jsonb NOT NULL` with versioned Standard default. Store mode, selected platform-link ID, delay, and bounded rule objects together, under the fanlink's existing access rules. Reference existing link IDs rather than copying destination URLs.
2. Nullable `clicks.attribution jsonb`: validated UTM fields, permitted click IDs, effective mode/rule, and `manual_click` versus `auto_redirect` navigation kind.
3. Nullable `clicks.tracking_event_id uuid` with a unique partial index for non-null IDs. Reuse each event's ID across retries/fallback writes; preserve historical rows.
4. Validation triggers for config shape, modes, unique safe rule keys/UTM matches, length/count limits, delay, contact conflicts, and exact destination membership/activity/URL validity. Use triggers for cross-row validation, not CHECK constraints.
5. Destination maintenance triggers safely disable affected settings/rules on deletion, deactivation, or invalid URL changes. Do not block ordinary platform maintenance. Runtime validation also handles stale data/races.

Validate HTTPS, platform hosts/content paths, no credentials/private hosts/unsafe schemes/MDistro self or alias targets. Spotify track fanlinks require `open.spotify.com/track/{id}`, never album/search content. Do not rewrite unrelated platform rows.

Keep RLS intact; no widened permissions, new configuration table, credentials, or external account. Migration tooling generates its file and refreshes types. Re-query columns/defaults, validation behavior, and migration history after application.

### Exact files

Existing files to update:
- `src/pages/CreateFanlink.tsx`: Publish-step controls; create Standard first, obtain platform-link IDs, then save confirmed config; safe partial-failure message.
- `src/pages/EditFanlink.tsx`: controls, confirmation, test/reset; save platform changes before config; reload/invalidate saved data.
- `src/pages/FanlinkPage.tsx`: early redirect resolution and shared tracking/navigation for all current public routes; Standard unchanged.
- `supabase/functions/track-geo/index.ts`: validated fanlink attribution, published destination validation, event deduplication; preserve unrelated pre-save handling.
- `src/pages/FanlinkAnalytics.tsx`: distinguish automatic redirects from genuine taps; historical results unchanged.

New reusable files:
- `src/components/FanlinkRedirectSettings.tsx`: shared owner controls.
- `src/components/FanlinkRedirectFallback.tsx`: accessible status, continue/cancel.
- `src/lib/fanlinkRedirect.ts`: parsing, validation, matching, forwarding.
- `src/hooks/useFanlinkRedirect.ts`: countdown, cleanup, loop guard.
- `src/lib/platformNavigation.ts`: extract existing safe manual Spotify handoff; automatic navigation uses HTTPS.
- `src/lib/fanlinkTracking.ts`: bounded keepalive dispatch, attribution and stable IDs.
- `tests/fanlinkRedirect.test.ts`, `tests/fanlinkTracking.test.ts`, `supabase/functions/track-geo/handler.test.ts`: focused tests; injectable data access, no production test writes.

Tooling creates the next `drizzle/migrations` file and generated types. Maintain `roadmap.md` and record architecture in `AGENTS.md`.

### Attribution and analytics

Capture attribution before navigating. Preserve the five requested UTM fields plus `fbclid`, `ttclid`, `gclid`, `msclkid`, and existing campaign/ad-group/ad identifier aliases, with explicit length bounds. Record the validated rule key internally. Forward only approved attribution keys—not arbitrary query values, credentials, personal data, or routing selectors.

Keep the saved destination path, existing non-attribution query values, and fragment. Incoming approved attribution overrides same-name attribution only; never alter the track ID. Respect existing consent gates for advertising identifiers/provider calls. Advertising refusal must not prevent navigation or basic fanlink activity recording.

Dispatch one page view and one outbound navigation through existing analytics paths before leaving, using stable IDs and keepalive. Handle non-OK HTTP responses as well as rejected requests. Use bounded fallback without trapping fans; do not promise guaranteed delivery during network/browser failure. Keep platform-name/null-page-view conventions.

Real manual taps retain existing consent-gated Meta/GA/TikTok conversion behavior and TikTok browser/server deduplication. Mark automatic redirects automatic; do not fire `ClickButton`, `Lead`, or `generate_lead` as though someone tapped. Keep permitted provider page views. Dispatch does not prove provider receipt or advertising attribution.

### Navigation, fallback and previews

Display “Opening Spotify…” (or selected platform), exact destination, accessible announced status, manual continue and stay/cancel. Avoid announcing every timer tick. Use replacement navigation for automatic redirects; clean up timers/listeners; guard one automatic attempt per visit against remount/back-navigation loops while allowing later fresh visits.

Invalid/missing destinations, expired/unpublished pages, disabled rules, or cancellation never start a timer. Fall back to platform choices where appropriate. Manual continue can use existing Spotify Android handoff with HTTPS fallback; do not promise an installed app opens or add native integrations.

Leave `api/og.ts`, `supabase/functions/_shared/meta.ts`, hosting rewrites, crawler HTML and canonical URLs unchanged. Redirects are human SPA behavior. Verify WhatsApp/search previews retain fanlink information for plain and campaign-query URLs.

## Mapami configuration

Verified live individual published fanlink:
- URL: `https://md.malpinohdistro.com.ng/ade-s-kay/mapami`
- Fanlink ID: `d7808777-2d6c-453a-809a-20316b075554`
- Track ISRC: `QZNJZ2686792`
- Active Spotify platform-link ID: `631986e6-0651-4927-83bc-ea08173f1908`
- Exact saved URL: `https://open.spotify.com/track/2L84KOqCyVp4RljQnMH4CW`

After approval/implementation, re-read these exact records. If still valid, configure only this fanlink for Smart Redirect to that existing link ID with a 1-second delay, using the same stored settings its owner can manage on the website. This is a targeted row update, not hardcoded routing or migration seed.

Do not substitute the separate “Healer + Mapami” release's album URL (UPC `759169250008`). Healer ISRC `QZW9K2614670` and Mapami ISRC are metadata, not URLs. If Mapami's track URL disappears/becomes invalid, leave Standard and report the missing URL for the owner to add.

## Implementation and acceptance

1. Reconfirm schema/Mapami; apply and verify migration.
2. Implement shared validation, matching and attribution with isolated tests.
3. Add owner controls and public navigation/analytics.
4. Browser-test desktop/phone: Standard unchanged; immediate/delayed; campaign match/nonmatch; fallback/cancel; invalid/deleted link; back navigation; consent refusal; tracking/save failure; owner/non-owner access; every public fanlink route. Intercept external sends/navigation to avoid real ad conversions.
5. Run focused tests, supported typecheck/build checks and diff review; verify crawler previews. Report actual results and unverified physical-device/provider behavior.
6. Deploy changed `track-geo` only to this project's Lovable Cloud after checks. Release the website through its current Vercel workflow. Activate Mapami only after the compatible website is live, then verify its settings/behavior. Do not claim deployment or Spotify-app testing not performed.

No app-code edits, schema/data changes, deployments, or activation occur while awaiting approval.
