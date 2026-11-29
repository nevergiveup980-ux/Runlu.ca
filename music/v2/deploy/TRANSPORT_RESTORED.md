# Restore listening controls — 2026-11-28

User screenshot confirmed the V2 cards exposed only native transport, losing the earlier offline player's seek/queue/repeat experience. Earlier offline acceptance code already included ±10-second seek, previous/next and off/one/all repeat; this change restores equivalent controls to saved local and private cloud cards.

`transport.mjs`: previous/next, ±10s (bounded), play/pause, shared queue repeat off/one/all, auto-next until queue end, repeat-all wraps. Only currently loaded page entries participate; unloaded cloud pagination is not silently fetched. Native audio remains the playback engine. Cloud next loads an authorized full-file source when needed, with failure prompting a manual tap. OS may block an automatic transition; no retry loop or false success.

Decorative bar animation runs on `playing`, stops on pause/waiting/end/error, and respects reduced motion. It is a playback-state indicator, not measured waveform/frequency analysis. No AudioContext is added, preserving native/background audio. Optional OS previous/next controls are registered and removed on private-session cleanup. Cloud library refresh now cleans removed queue entries/media/Blob references.

Verified:
- Chromium and WebKit deterministic transport UI tests: previous/next, seek bounds, repeat states/native loop, auto-next, animation state, reduced motion, mobile width and >=44px targets pass. Synthetic play/pause events; not real audio or device proof.
- Chromium batch import/storage/metadata/download regression passes; music Node 77/77, Chromium multilingual regression and 555-page static language check pass.
- Mobile screenshot visually checked. New deterministic UI check added to free CI.
- Prior real playback-clock stall remains unresolved; these UI tests do not replace genuine iPhone audio/locked-transition acceptance.

Deployed to existing music-only preview (16-file source allowlist): dpl_5gHVSno9ux6yznSRayxBTYqjPftt READY.
Fixed entry: https://runlu-music-iphone-preview.vercel.app/music-studio-v2.html
Same origin as batch-import preview: existing local library is retained. No schema/data changes, generation, new service, main merge or main-site release.

iPhone: refresh fixed entry without clearing website data; play a saved song, verify animation, pause, seek ±10 seconds, previous/next; cycle repeat off/one/all; play near end to check continuation/wrap. Repeat with screen locked. Safari may require a new tap after a transition; report iOS version and exact action if blocked. Animation is intentionally disabled by system Reduce Motion settings.
