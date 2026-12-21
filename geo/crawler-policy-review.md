# GEO-005 — crawler access and security review

Status: review only. No production or edge configuration changes authorized.

## Baseline
- robots.txt allows public crawling and explicitly excludes six operational paths in each of four groups.
- Registry validator additionally excludes the path segment pulse; robots.txt does not explicitly exclude it.
- _headers contains cache rules, not authentication or crawler verification.
- 107 AI sitemap URLs passed the prior static scan; this is not a runtime authorization test.

## Policy boundaries
- Search discovery, model training, and user-initiated retrieval are separate purposes.
- Preserve current public crawler permissions pending owner review.
- User-agent strings alone are not proof of crawler identity.
- Verify providers using their official published mechanisms before any edge allowlist.
- Never exempt verified crawlers from private resource authorization.
- robots.txt and noindex are not access controls.
- Do not expose private paths, credentials, raw visitor IPs, or operational logs in public reports.

## Release gates
1. Review public crawler policy and private path inventory.
2. Test robots group consistency and sitemap compatibility offline.
3. Verify runtime authentication and edge settings using authorized read-only access.
4. Review abnormal traffic controls without changing production or incurring costs.
5. Obtain explicit owner approval before any production policy change.

No live load testing, paid services, firewall changes, or production deployment in this review.
