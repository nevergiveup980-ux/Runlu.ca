# RCG-001G-01 — isolated integration contract

Status: candidate; no environment provisioned by this document.

## Environment
- First use disposable PostgreSQL 16 and a local HTTPS test gateway; synthetic messages only.
- No production database URL, service-role key, production cookies, or production deployment.
- A hosted preview requires separately verified free capacity, isolated credentials and explicit authorization if provisioning or billing changes are required.
- Refuse startup if the preview database identity cannot be verified against an explicit allowlist; never fall back to production.
- Apply drafts in dependency order as verified in rcg-db-tests.yml; include seed, session lifecycle, message state, capacity and moderation drafts.
- Runtime, moderator and monitor connections use separate narrowly scoped login identities with only their required role memberships. Never use a database owner for application requests.

## Integration gates
1. Same-origin HTTPS gateway, ingress authentication and trusted abuse-key derivation; strip caller-supplied internal headers.
2. Issue anonymous identity on first post; verify HttpOnly Secure SameSite=Strict host-only cookie, restore session after reload, revoke and expire.
3. Two independent browser contexts: publish, read, reply, react, report, delete; verify persistence after restart, ownership isolation, pagination and redaction.
4. Real moderator authentication and authorization; reject anonymous and forged roles; verify audit and block/unblock using separate credentials.
5. Capacity snapshots and private read-only PULSE integration; no public metrics, no automatic upgrade.
6. Active-room updates and background suspension; measure actual request and bandwidth costs before choosing realtime transport.
7. Five-language public UI, mobile/desktop navigation, forum regression, privacy notice and deletion limitations.
8. Verify no production writes, no secrets in logs, no public preview indexing; record test evidence and unresolved defects.

## Stop conditions
Stop on production target ambiguity, unexpected billing, credential exposure, failed permission tests or migration errors. No main merge or production deployment before explicit approval.
