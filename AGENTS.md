# Architecture rules

- Keep subscription request validation and error mapping in a function-local handler with injectable database access; this permits tests without modifying production records.
- Spotify web OAuth must bind state to a random, expiring browser-session nonce and a same-origin callback/return path; this prevents unsolicited callbacks while preserving the deployed token exchange.
- Keep fan playlist selection credentials hashed, expiring, uniquely bound to one action, and atomically consumed; this prevents cross-fan writes and replay.
- Share server-only Spotify pagination and playlist reconciliation in supabase/functions/_shared/spotifyPlaylists.ts; only owned per-fan playlists are eligible, and bounded serialized workers reconcile Spotify items before retrying writes.

- Keep fanlink redirect resolution and safe attribution in shared helpers; store owner configuration on each fanlink and reference existing platform-link IDs, so automatic navigation never becomes hardcoded or a manual-tap conversion.
