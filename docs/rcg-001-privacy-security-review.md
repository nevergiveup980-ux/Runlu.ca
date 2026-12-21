# RCG-001G-12B — privacy and security review
Candidate branch only; no production changes.

## Findings from source review
- P1: session-lifecycle delete_message rejects blocked, revoked and expired identities. Preserve posting restrictions; design a separate owner-verified deletion path for blocked users. Never accept nickname as ownership evidence.
- P1: session_status returns null for blocked identities and gateway clears cookie on invalid status. Merely changing delete_message cannot solve blocked-user access. Design and test the complete cookie, status, UI and authorization lifecycle before changing behavior.
- P1: lost/expired credentials cannot establish ownership. Provide a verified private privacy contact, manual assessment, minimal evidence collection, and documented removal decisions. No automatic ownership recovery by nickname.
- P1: backup retention and restoration deletion propagation are unverified. Before launch document provider retention and a restoration procedure preventing deleted bodies from being republished.
- P1: actual provider logs, network metadata, processors, jurisdiction and retention remain unverified. Do not promise untraceability.
- P1: production Access Worker, bindings, actual database project correspondence, quotas and private route coverage remain unverified.
- P2: issuance quota stores hourly derived keys without scheduled cleanup. Define a bounded retention policy and isolated cleanup tests; do not delete messages or identities by age as a side effect.
- P2: moderation audit retention, report retention, age/access policy and verified contact channel need owner review.
- P2: identity blocking does not guarantee person-level exclusion; new anonymous identities remain possible.

## Acceptance
Test blocked owner deletion without enabling publish/react/report; cross-owner deletion denied; expired/revoked credentials remain denied; no nickname-based recovery; deletion markers preserve reply relationships; private contact and restoration procedure verified. Verify signed-out denial for every private route and actual owner login. Confirm capacity and no new charges before hosted preview. Use synthetic content only. No production migration, deployment or billing changes without approval.

No claim of legal compliance or complete security review is made. Findings above are release gates, not completed fixes.
