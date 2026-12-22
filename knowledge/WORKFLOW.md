# RUNLU KNOWLEDGE — Phase 0 editorial workflow

This is a **RUNLU website section**, not a separate app. Prototype branch only; do not deploy without review.

## Lifecycle
1. **inbox**: record discovery URL, publisher, date, jurisdiction, topic; no public display.
2. **draft**: write an original summary and add source evidence and translations.
3. **verification**: independently check facts, jurisdiction, copyright/license and translation.
4. **approved**: record named reviewer and review date; all three review booleans must be true.
5. **published**: make visible after explicit editorial approval and deployment.
6. **retired**: retain version and explanation; do not silently delete history.

## Safety gates
- Unknown, restricted or prohibited license: do not ingest copyrighted source content.
- Open metadata does not grant rights to the underlying full text.
- Jurisdiction-specific guidance must identify region and effective date.
- Do not represent example records as verified knowledge.
- Never store secrets, private customer data, or proprietary warehouse data here.
- Never automate public publication directly from collection or translation.
- New content should be data-driven, not hand-edited into HTML.
- Use Git review history initially; a database and editorial dashboard may follow once needed.

## Files
- `data/schema.json`: proposed JSON Schema contract.
- `data/records.json`: nonpublic draft records, not published knowledge.
- `data/published.json`: reviewed public export; currently empty.
- `index.html`: prototype UI loading only `data/published.json`, not raw drafts.
- `intake.html`: local JSON draft generator; does not submit or publish.

## Next engineering acceptance
- Keep structural checks, publication gates and end-to-end tests green in GitHub Actions.
- Prepare first real source-backed records as drafts; verify source access, claims, licensing and all four translations before approving.
- Test search, region filters, four languages and mobile accessibility.
- Verify rights and factual accuracy before public launch.

## Internal review Foundation 2.0

The legacy approval booleans are necessary but insufficient. Before any public export,
record separate human signoffs for facts, practice, EN/ZH/ZH-Hant/FR/ES and every source's
rights in the version-bound internal ledger. Follow [INTERNAL_REVIEW_V1.md](INTERNAL_REVIEW_V1.md)
and [the reusable worksheet](reviews/INTERNAL-REVIEW-TEMPLATE.md). AI assistance must
be disclosed and cannot sign or claim external expert review. These read-only tools
never promote, publish or deploy records.

Use `node knowledge/asset-registry.cjs` for a read-only inventory across structured records, practical-guide files, and the explicitly registered templates and tools. The allocator reserves all existing guide IDs as well as records and history. No automatic migration or publication.
