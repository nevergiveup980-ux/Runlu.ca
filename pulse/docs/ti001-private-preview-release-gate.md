# TI-001 E07-I — private preview release gate
Status: candidate only; no deployment authorization. Evidence: CI run 49391587338, commit 1389264ed52d9097d739ae1c8d00215fc69382ad, 84 passed / 0 failed / 0 skipped, Wrangler 4.173.1 dry run, 69.39 KiB (18.50 KiB gzip).
 
## Environment gates (all pending live verification)
- Confirm account ownership, Worker/Access plan and remaining usage; stop if a paid upgrade is required.
- Reserve exact hostname ti-preview.runlu.ca only after confirming no existing use. Do not modify pulse.runlu.ca.
- Create exact-host Access application, owner-only allow policy; no bypass or broad domain allow.
- Supply TI_ACCESS_ISSUER, TI_ACCESS_AUDIENCE, TI_OWNER_EMAIL in private configuration; CF_ACCOUNT_ID and least-privilege CF_ANALYTICS_TOKEN as Worker secrets. Never commit values or paste tokens into chat.
- Independent Worker name runlu-ti001-preview, explicit wrangler.ti-preview.jsonc, workers.dev and preview URLs disabled. No production branch merge or production deploy workflow.
- Verify the Access policy before exposing any route; explicit owner approval required for provisioning and routing.
 
## Acceptance gates
1. Anonymous browser and direct API requests cannot retrieve HTML or report JSON; invalid identity, hostname and method denied.
2. Owner login opens the five-language preview; language/range changes preserve mode.
3. Live RUM report matches the existing PULSE scope and timestamps for 1/7/30 days; discrepancies retained and unknowns never converted to zero.
4. Missing or failed provider returns unavailable, never synthetic fallback. HTTP/security/human counts remain unknown until independently sourced.
5. iPhone layout and existing PULSE regression check; confirm no production deployment or paid plan change.
 
## Rollback
If authorization, data scope or cost verification fails, stop. Remove only the newly created preview route if provisioned; disable preview access and revoke only preview-specific credentials if created. Do not remove shared production credentials, modify existing Access rules or merge the PR.
 
## Remaining build risks
Wrangler dependency range lacks a lockfile; runtime/module/dependency deprecation warnings are recorded. Dry-run is not a live environment test.
