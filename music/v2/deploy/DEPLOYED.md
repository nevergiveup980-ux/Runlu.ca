# iPhone test deployment — 2026-11-28

User explicitly approved deployment for iPhone testing. Reused existing Vercel project `runlu-music-iphone-preview`; no new project, database, paid plan or service was configured. Supabase access still uses the existing publishable key and verified user JWT, never a server secret. Normal existing-host usage quotas still apply.

Entry: https://runlu-music-iphone-preview-zatu5w6f3-runlu.vercel.app/music-studio-v2.html
Deployment: `dpl_71Hxb9USzXDMEh8i2Fxamsuf3dkY`, READY (preview, target null). No production alias assigned, no main merge, runlu.ca unchanged. Source based on `94862c90` plus this deployment adapter and test-build copy update.

`package.mjs` supplies exactly 15 allowlisted source/build files. `build.mjs` copies only browser assets to public. Backend source stays outside public. `api.mjs` exposes only metadata/access tickets, verifies user and owner through existing handler/RLS, rejects cross-origin access and generation POST. Audio is fetched directly from private Storage using its short-lived authorization, then kept in page memory for playback. No private MP3 is bundled or automatically uploaded. Page shell is public; private account data requires login.

Actual live checks:
- Page, new media module: HTTP 200.
- Library without JWT or with invalid JWT: HTTP 401.
- Cross-origin library: HTTP 403.
- POST: HTTP 405; audio proxy/nonallowlisted routes excluded.
- Backend source and `.env`: HTTP 404.
- Chromium 390×844: modules load without JS errors, language switch and V2 recipe work, login form visible; zero POST requests.
- Runtime error/fatal scan: no matching logs in 10-minute window immediately after deployment. This is limited smoke coverage, not long-term monitoring.
- Local deployment adapter rejection checks passed; media/handler 9/9 and 555-page language check passed.

Real owner login/play/download on this new hostname and actual iPhone locked playback remain USER acceptance steps; no credentials were obtained or owner data changed. Prior headless WebKit clock stall remains open. Do not claim genuine device success.

On iPhone Safari: open entry, log into RUNLU, load V1, tap native Play, lock after 10 seconds and listen beyond 90 seconds and through song end. Test lock-screen pause/resume. Download via MP3 button; if preview opens, Share → Save to Files, then verify filename and offline play. Refresh/relogin confirms saved cloud V1. No paid generation exists in this test build.
