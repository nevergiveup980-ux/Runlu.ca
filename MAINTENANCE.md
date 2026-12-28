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

## Weekly audit — 2026-12-28

- Baseline `b8ad1629f49f4334fcf9ceb211de5b97bac0c8f7`: Site integrity run 52306279490 passed (908 HTML pages); Pages run 52306276273 passed; video checks 52306279574 and 52306279902 passed.
- Root homepage, digital, Forum, Privacy, Support, 404 and three sitemaps: sampled local href/src and sitemap loc targets exist in the baseline tree. Sitemap entries: 333 public, 107 AI, 13 video. Robots declares all three; 404 retains noindex,follow. No crawl or access settings changed. Robots is not access control.
- LIST directory and product page now agree on public App Store listing; do not apply older approval-only wording from PR #623 or #398. Restore only the missing four-language LIST policy links, pointing to the existing policy; no policy terms changed. PR #397 and #623 overlap; leave open pending owner review.
- Forum source labels early beta, browser-only posting, provider-key prerequisites and local cost estimates. No live provider calls or billing verification. Public search snapshots may be stale; do not infer current regional availability from them.
- Remaining: external link HTTP and browser/device testing, live CDN/404 response, full privacy/support inventory, current publication QA, Node 20 action deprecation. No merge without explicit owner approval.
