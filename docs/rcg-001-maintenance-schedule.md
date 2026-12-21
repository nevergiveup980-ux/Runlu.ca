# RCG-001 maintenance schedule (candidate)
No production scheduling, extensions, credentials or paid resources are authorized by this document.

## Schedule
Proposed daily at 03:00 UTC. Run only in the verified Garden database with a dedicated login assuming rcg_quota_maintenance. Never use a database owner or service-role credential. Call rcg_private.cleanup_issuance_quota() once per run, at most 1000 expired quota rows. No catch-up loop or automatic retry. Alert privately if the batch reaches 1000; review backlog before increasing cadence. Prevent overlapping runs using scheduler concurrency controls. Set a 15-second statement timeout. Failure must not trigger a different cleanup method.

## Audit
Record UTC start/end, outcome, deleted row count (0–1000), and sanitized failure category in a private operations channel. No raw IP, abuse keys, credentials, SQL error details, nicknames or message bodies. Proposed audit retention 30 days; confirm actual provider retention and deletion capabilities before activation. Do not expose through public PULSE routes.

## Release gates
Verify actual scheduler availability, free quota, project identity, least-privilege login, non-overlap, timeout, private audit access, failure behavior and ability to disable the job. Test with disposable data first. No automatic paid upgrade. Require explicit owner approval before enabling any hosted schedule. Historical conversations, reactions, reports and moderation audits are outside this job's scope.
