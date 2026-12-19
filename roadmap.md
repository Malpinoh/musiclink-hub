# Roadmap

## Current request: fan-selected Spotify playlists
- [x] Review callback, playlist selection, live schema, and release-day execution.
- [x] Apply additive migrations and implement secure selection and retry-safe playlist adds.
- [ ] Run focused tests and callback browser checks; inspect build and diff.
- [ ] Deploy and smoke-test the three relevant Lovable Cloud functions.
- [ ] Real Spotify authorization and release-day end-to-end check (requires a consenting Spotify account).

## Previously deferred (outside this request)
- [ ] Complete public-preview and ad verification across routes (requires separate follow-up).

## Current request: reusable fanlink redirects
- [x] Apply and verify additive redirect/attribution schema.
- [x] Implement owner settings, public lifecycle, and safe tracking.
- [x] Run focused tests, typecheck/build, browser and metadata checks (30 tests; Deno check/test; Vite build; mocked browser checks).
- [x] Confirm track-geo backend release and no-write CORS/method/validation smoke checks.
- [ ] Verify compatible Vercel website deployment; current production bundle lacks redirect support.
- [ ] Enable Mapami after compatible Vercel deployment is verified; exact active track URL revalidated, currently safely Standard.

Current redirect verification limits: owner create/edit writes were intercepted in browser tests; no physical Spotify-app test or provider attribution verification. Vercel deployment and Mapami activation await available credits and a verified compatible production version.
