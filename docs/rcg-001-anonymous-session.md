# RCG-001BC-06 — Anonymous session contract (candidate)
No production deployment or database changes authorized.

## Same-origin gateway
Use a dedicated HTTPS same-origin gateway. The browser never receives the upstream bearer token in JSON. The gateway extracts the token from successful issuance, sets an HttpOnly Secure SameSite=Strict host-only cookie named __Host-rcg_session (Path=/), and returns only a success indicator. Never log cookie, token, or upstream secrets. Forward bearer only to the fixed trusted upstream. Reject foreign or missing Origin on state-changing requests; require JSON POST and reject redirects. Do not forward arbitrary headers. Cache-Control: no-store. Existing bearer client remains preview-only until gateway integration is tested.

## Lifecycle
Candidate cookie lifetime 90 days, renewed only after verified session activity; server-side expiry and revocation required before enabling persistence. Anonymous identity remains separate from account authentication. A session status endpoint returns only validity and public nickname, never token or internal ID. Explicit forget-device clears cookie and revokes credential; distinguish this from deleting messages. Expired or revoked sessions cannot publish, react, report or delete. Public history remains readable. No automatic identity issuance on page load. Existing messages remain unless deleted or moderated under policy.

## Limitations
Same-browser persistence is not cross-device recovery. Clearing cookies can lose access to prior posts; disclose before posting. Recovery codes are deferred pending threat model. Cookie lifetime is a proposed default, not approved retention policy. Do not enable until expiry/revocation, CSRF, gateway, cookie and browser tests pass. No real user data in tests.
