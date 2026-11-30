# Creation-first studio and generation integration proposal — 2026-11-29

Status update: the approved free-task table/RPC/API phase below has since been implemented; see FREE_JOBS_2026-11-29.md. Configuration is ready. User-provided iPhone evidence verifies password recovery, sign-in and empty-library reading; see AUTH_FEEDBACK_FIX_2026-11-29.md. Real provider generation remains unimplemented and disabled. The architecture findings below describe the original pre-implementation review.

## Completed in this change

The first screen now starts with a song idea/prompt, optional title/lyrics, style, voice (including duet/instrumental), and song language. Free local validation, explicit browser draft save/recovery/export, V2 example loading and four UI languages are implemented. Editing invalidates the prior review. The result is labeled `runlu-music-creation-draft`, not a generated song. No job ID/audio/success is invented. Only a save click persists authored text locally; no generation or content POST occurs.

Generation control remains visibly disabled with an explanation. This is a first development slice, not completion of prompt → generated audio. Existing private library, batch import, transport, animation and download remain below the creative entry.

## Read-only architecture findings

On 2026-11-29, the existing Supabase public music tables were queried by name only: `runlu_music_songs`, `runlu_music_versions`. There is no persistent music job table. No row/user-data change was made.

`music/job-service.mjs` is an injected orchestration core, explicitly not a deployed endpoint. Its old contract lacks duet/blues_pop. `generate_full_song.py` is an explicitly paid, single-request operator CLI; requires server secret and supplied lyrics for vocal songs. It does not automatically connect browser jobs to private publishing. GitHub Actions artifacts are not the user download system. Prompt-only vocal creation needs deliberate lyrics-from-idea support rather than silently sending empty lyrics through the current CLI.

## Proposed next phase — requires approval before database/configuration changes

1. Add only `public.runlu_music_jobs` in existing Supabase. Fields: id, owner_id, idempotency_key, immutable request snapshot/hash, status, created_at/started_at/finished_at, reserved song/version UUIDs, provider request reference when available, redacted error_code. Unique `(owner_id,idempotency_key)`; same key/different snapshot rejected. RLS owner SELECT for registered nonanonymous users; browser writes forbidden. Avoid touching V1 audio or unrelated product/billing tables.
2. Add reviewed server-only RPCs for submit/claim/finalize. Submit derives owner from verified JWT, reserves immutable output IDs and atomically creates one queued job. Claim is compare-and-set `queued → running`, one provider invocation. Existing injected service tests can be reused/extended for duet and prompt-only lyric mode. Do not enable old unrelated credit plans.
3. Add authenticated POST `/api/music/jobs` and GET `/api/music/jobs/:id`. Server verifies Supabase user on each request. Page remembers job identity for status recovery; no API secrets in client. UI states come from the durable server job: queued/running/completed/failed/needs_review. Reading status can retry within limits; billable generation cannot auto-retry.
4. Implement worker in the EXISTING music preview backend, first using injected no-charge fixtures. Confirm host duration/resource limits before deployment. Atomic claim prevents duplicates. Timeout/ambiguous provider acceptance becomes needs_review; no automatic second request or fake refund/success. No new paid queue/service is proposed. If existing free allowance cannot support it, stop for cost approval.
5. On verified complete MP3: decode/type/duration/hash checks; write a new private object without upsert; use existing immutable publish transaction to add a new song/version. Only then mark completed/audio_available. Reconcile publish/job failure without another provider call. UI refreshes owner library and opens the saved player's play/download controls. Failed generation has no ready file. V1 remains immutable.
6. Before any real call: approve provider, exact per-request/total test budget and permitted accounts, then configure secrets directly in Vercel project Settings → Environment Variables. Existing provider variable name is `RUNLU_MUSIC_GEMINI_API_KEY`; scoped Supabase server credential may be needed for job/output writes. Never send keys to chat, expose them in browser/source, or copy GitHub secret values into logs. Missing access stays blocked. No secrets were retrieved/configured here.

Approval can be limited to task-table/RPC migration and free end-to-end fixtures, with all billable calls still disabled. Paid generation is a separate approval. A database proposal does not itself authorize execution. Original project rules explicitly require approval before migrations/new keys/configuration/costs.

## Verification

Music Node/job-contract 80/80 pass (3 new draft validation/no-fake-job tests). Chromium and WebKit creation-first tests pass: four UI languages, prompt-only state, unchanged authored fields, explicit save/reload/export, stale review invalidation, V2 example, zero POST/audio/jobs. Chromium existing language and deterministic transport checks pass; static 555-page language check passes. Mobile screenshot inspected; Safari select appearance adjusted for 48px targets. Earlier real playback-clock limitation is unchanged; no genuine iPhone or real-generation pass claimed.

Reused existing music preview project; no main merge, main-site release, new paid service, cloud data mutation, provider call or secret configuration. Test deployment details are appended after live verification.

Live candidate verification passed on HTTPS (Chromium mobile viewport): all draft assertions above, no POST. Deployment `dpl_FoUk2zNkh5cUPQLrczb4N6kMpPRb` READY. Fixed entry updated: https://runlu-music-iphone-preview.vercel.app/music-studio-v2.html . Same browser origin preserves local songs/drafts. Runtime API remains read-only for private songs; no generation endpoint is activated.
