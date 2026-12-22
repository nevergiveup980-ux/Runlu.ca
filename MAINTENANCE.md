# RUNLU Website Maintenance

## Branch policy

- `main` is the production baseline for runlu.ca.
- Use `release/*` for release preparation and `feature/*` for focused work.
- Avoid direct edits to `main` except emergency recovery.

## Release flow

1. Create a branch from current `main`.
2. Make focused changes.
3. Run the repository site checks.
4. Review the diff for content truthfulness, privacy, links, and product status.
5. Open a pull request into `main`.
6. Merge only after checks pass.
7. Verify runlu.ca after deployment.

## Truthfulness rules

- Never fabricate visitor counts, members, testimonials, analytics, product availability, or AI activity.
- Demo content must be labeled as Demo.
- Features that are not connected must say so.
- Product release wording must match the actual shipping state.

## Sensitive data

Never commit passwords, API keys, access tokens, private keys, recovery codes, or production secrets.

## Weekly audit — 2026-12-14

- Baseline `278cceee`: Site integrity and Pages deployment succeeded; four-language static check covered 814 HTML pages. Publication QA and Memory Integrity last succeeded on `02e6c440`, not the same commit.
- Registry LIST wording lagged behind the product page (Apple approval October 5; public release unconfirmed). Align four languages without asserting store availability. Restore LIST privacy policy links in all four languages to match Support discovery.
- Forum gateway and demo labeling reviewed statically; no live AI request or paid service used. Provider availability and billing not verified.
- Sitemap XML (285 entries), AI sitemap (67 entries), robots and noindex 404 reviewed; no configuration changes. Robots/noindex are not access control. External URLs and device behavior require separate verification.
- PRs #534, #574 and #575 overlap merged #576; #397 and #398 overlap this candidate. Review before any closure or merge; no existing PRs closed automatically.
- Node 20 action deprecation warning observed; workflow upgrades require separate compatibility review.
- Merge requires explicit owner approval. Record exact candidate CI and post-deployment checks separately; do not treat a skipped CDN job as a pass.
