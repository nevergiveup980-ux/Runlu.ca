# GEO-008A — publishing automation contract
Scope: offline candidate discovery and review, not automatic publication.
1. Compare tracked public sitemap URLs against AI sitemap and explicit public registry. A difference is a review candidate, never proof of eligibility or external indexing.
2. Accept only canonical HTTPS runlu.ca URLs; reject credentials, query strings, fragments, traversal and private paths. Never fetch unknown or private endpoints.
3. Require explicit public eligibility, canonical URL, source revision, content category, factual metadata and language mapping review before registry changes. Missing or ambiguous metadata blocks promotion.
4. Generate candidates through existing GEO generators and preserve historical entries. Deletion requires separate owner approval.
5. Run existing regression and privacy checks plus candidate discovery tests. Static checks are not runtime authorization proof.
6. Human-approved PR is required before changing root llms.txt, sitemap-ai.xml or runlu-entity.json. No automatic merge, deployment, paid API, private telemetry or PULSE runtime changes.
7. Record candidate counts and reason codes only; do not publish raw private content or logs. PULSE may later consume approved public metrics through its separately authorized integration.
Next: implement offline sitemap comparison and conservative review queue; test malformed inputs and private-path exclusion.
