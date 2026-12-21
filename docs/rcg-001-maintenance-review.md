# Garden maintenance subsystem acceptance
Candidate branch only. No production activation.
## Verified CI evidence
- PostgreSQL integration run 83: https://github.com/nevergiveup980-ux/Runlu.ca/actions/runs/50709953336
- Frontend run 51: https://github.com/nevergiveup980-ux/Runlu.ca/actions/runs/50709949145
- Chat contract run 30: https://github.com/nevergiveup980-ux/Runlu.ca/actions/runs/50709953352
Verified disposable database cleanup, role isolation, bounded batches, runner audit behavior, cross-connection contention and rollback recovery. Lock key (724001,12) is a candidate reservation; verify against target database conventions before deployment. Transaction lock prevents concurrent execution, not sequential duplicate triggers. The 15s timeout is configured for the CI login, not proven by a forced timeout test.
## Decision
Freeze nonessential maintenance development. Move to isolated preview readiness. Keep scheduler disabled until explicit approval, verified project identity, free quota, provider logging/retention, scheduler identity and concurrency configuration, private audit destination, timeout and disable procedure are confirmed.
## Preview gates
Use synthetic data and isolated credentials; no production writes or new paid services. Verify public chat navigation, five languages, history persistence, session ownership, moderation and private PULSE authorization. Confirm actual hosting route, origin, database isolation, provider logging, privacy/contact and deletion policy. Record outstanding failures; do not merge or deploy production without owner approval.
