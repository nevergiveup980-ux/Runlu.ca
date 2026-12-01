# Gemini API integration — development status

Updated 2026-11-30 (America/Edmonton). Schema approved by user and applied; no live generation, audio uploads, app deployment or billing activation performed.

## Implemented in this change

Server-only Lyria 3.5 REST adapter, validated creation prompt including duet/lyrics,
explicit OFF-by-default switch, bounded response stream, sanitized errors, fixed
Google endpoint, redirect rejection and exactly one request per invocation.
Trusted worker contract claims authorization once, publishes verified audio before
completion, and marks uncertain provider/publication failures for manual review.
All tests use synthetic credentials and injected fetch/store/publisher implementations.
MP3 signature check is preliminary, not a decode test.

## Not yet connected

Existing HTTP routes still accept validation_only; public app does not invoke the
new adapter. No durable paid store, publisher adapter, billing confirmation UI or
worker dispatch is installed. Existing Python publish_audio.py provides full decode,
private upload/readback/hash and version publication logic to reuse in the publisher;
it is an operator tool, not a production Node worker dependency. Review runtime and
time budget before choosing worker hosting; do not add a paid service implicitly.

## Concrete database/configuration proposal — approval required before execution

Keep runlu_music_jobs and its free-only constraints unchanged. Add a separate
runlu_music_generation_jobs table in the existing Supabase project, with UUID id,
owner FK, unique (owner_id,idempotency_key), immutable normalized request/hash,
model/price quote revision, approval timestamp, status, attempt_count (0 or 1),
started/finished timestamps, version FK and sanitized error. No audio or keys in rows.
Enable RLS: non-anonymous authenticated users may SELECT only their own jobs;
no client INSERT/UPDATE/DELETE. Anonymous and public roles receive no access.
Server-only RPCs perform admission and claim under row locks, reject conflicting
idempotency payloads, and atomically consume a single-use confirmation before POST.
Claim cannot repeat after running/needs_review, even after timeout or restart.
Before enabling, configure a server-enforced owner allowlist and explicit daily cap
(initial proposal: approved test owner only, one generation per 24h), plus a kill switch.
Actual monetary cap cannot be guaranteed from request count alone; verify provider
project billing controls and current price before enabling.

Reuse runlu-music-private, existing songs/versions and publish RPC. New UUID version
per result; upload without overwrite, fully decode, read back/hash, then publish.
Completion requires a committed version owned by the job owner. Publication errors
leave private orphan objects for review, never regenerate. Browser reads only existing
authenticated library/play/download APIs; never returns a service key or raw provider URL.

Deployment configuration (future approval): Gemini key in server environment only,
separate paid generation flag default false, approved owner/cap settings. Check key
presence without printing it. App must show per-song quote and explicit confirmation;
retain idempotency key across refresh, never automatically resubmit or retry payment.
Prompt requests a new original song; fixed V5 melody and precise duration/duet control
are not promised. No fixed-melody mode should silently become a new composition.

## Required follow-up acceptance

Implement and test proposed schema/RPCs in rollback fixtures, ACL/RLS/claim concurrency,
real decode publisher adapter and runtime, authenticated HTTP admission and confirmation
UI, refresh recovery, library handoff and iPhone playback/download/error flows.
Then request deployment and a separately approved single real generation test. Current
branch is NOT ready to enable paid generation or claim end-to-end integration.

References: https://aistudio.google.com/docs/music-generation
https://supabase.com/docs/guides/storage/security/access-control

## Verification this change

`node --test music/*.test.mjs music/v2/*.test.mjs music/v2/server/*.test.mjs music-studio-tools/job-contract.test.mjs`: 107 passed, 0 failed (14 new adapter/worker tests). No real provider requests, database mutations, real audio decode or iPhone device tests were performed in this change.

## Approved infrastructure applied — 2026-11-30

User approved the separate database/configuration proposal. Supabase migration
20261201032011_runlu_music_generation_jobs_gated applied to the existing project.
Its exact source is mirrored in supabase/migrations and music/v2/db/generation-jobs.sql.
Timestamp is UTC, so it falls on December 1. No new project/service created.
Live verification: enabled=false, daily_limit=1, allowlist empty, jobs empty.
RLS enabled on all three new tables, owner-only non-anonymous job reads and
service-only writes/RPC execution. Configuration tables intentionally have no
client policies or client grants (deny by default).

Real Supabase PostgreSQL transaction fixtures passed before and after migration:
confirmation/new-composition gating, quote binding, idempotency/conflict, daily
quota, disabled claim, owner binding, one claim, terminal no-retry, invalid version
rejection, immutable snapshot and role ACL/RLS. Fixtures rolled back, including
synthetic auth users and temporary changes to the kill switch/allowlist. These
are sequential DB tests; independent-connection concurrency is still pending.
Security advisors: the new configuration tables produce INFO for RLS without
client policies, intentionally deny-all. No WARN in new generation objects;
pre-existing warnings in other modules/auth are not changed by this work.

Added generation-store.mjs mapping server-only admission/claim/finish RPCs and
JWT/RLS reads, without mounting any new public route. Existing free jobs untouched.
Still pending: real decode/publication worker, HTTP admission, cost confirmation UI,
worker hosting/runtime verification and end-to-end/iPhone acceptance. Deployment,
allowlist activation and paid generation remain disabled and are not authorized
by this infrastructure approval. Earlier proposal sections describe planned work;
this section supersedes their statement that no durable store/schema exists.

Latest Node regression: 115 passed / 0 failed (8 new generation-store tests). Real database rollback fixtures also passed. No actual provider request or iPhone/device test in this change.
