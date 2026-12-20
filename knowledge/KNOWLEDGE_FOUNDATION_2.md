# RUNLU KNOWLEDGE FOUNDATION 2.0 — integration candidate

**2026-12-20 · isolated branch · no publication approval**

## Scope and baseline

Started from RUNLU main snapshot `5235f66dfb510663dae811dbe4c8da4b08721089` (RK-0019); integrated the reviewed changes proposed by #458 and the historical scoped author evidence from #462. The old workflow patch encountered a conflict with the newer RK-0006 live localization test; retain that test and extend the workflow. The two old PRs remain historical development work, unmerged and unchanged.

- Repair the record schema to represent evidence and source-use fields; keep the original RK-0001–RK-0005 records and empty public structured export byte-for-byte.
- Use independent, content/version-bound internal approvals for facts, practice, each language, and every source. AI support is not a human signature. No new signed review entries; existing evidence remains scoped.
- Support `zh-Hant` separately from the legacy simplified-Chinese `zh` key. A new structured public export requires all five language texts and approvals. Do not automatically translate or alter any existing public four-language guide or preview.
- Generate a **read-only** inventory from structured records, public-guide index/file presence, and an explicitly maintained catalog of selected templates/tools. The inventory does not claim that an article is currently deployed, independently verified, approved for reuse, or ready for release. Child IDs are scoped to existing RK identities and do not consume new RK numbers.
- Reserve both indexed and unlisted article filenames, drafts, published records, and archive history in the offline allocator. A malformed/missing guide index or missing linked guide file fails closed. Offline allocation is not a concurrent ID reservation service; commit/register allocated records promptly and recheck the current main state before merging.
- Correct exhausted-roll handling in the isolated multi-roll prototype. A zero length now skips the exhausted roll, not the next compatible roll. Negative or nonfinite lengths remain invalid; mixed dye lots stay prohibited by default. No seam, pattern, optimal packing, inventory availability, or installation authority is implied.
- No redesign, database migration, approval flags, article publishing or production changes.

## Asset inventory and taxonomy

The checked-in `data/asset-catalog.json` is an initial controlled domain/subject mapping; it does not override existing record categories or site navigation. Unmapped future assets are explicitly flagged rather than silently classified. Root IDs remain stable. The registry is derived on demand and distinguishes all four asset types; child registrations are intentionally a first batch, not an exhaustive tool/template audit.

Run `node knowledge/asset-registry.cjs` to obtain JSON, or `node knowledge/report-quality.mjs` for the editorial readiness report. CI preserves these as review artifacts. The source files and content fingerprints identify the asset; the internal-review digest is a separate approval binding.

At the checked baseline: **14 listed guides, 5 structured drafts, 0 structured published entries, 4 registered templates, 5 registered tools, 19 reserved RK IDs; next unreserved ID RK-0020**. Counts are different asset types, not a quality or publication score. Existing guide files have not been migrated into the structured publication dataset.

## Current acceptance

Local snapshot tests (Node v24.24.0): publication gate, internal review, asset registry, RK-0005/0006 preview checks, single-cut and multi-roll prototypes. The two historical multi-roll failures now pass, with additional exhausted-roll coverage. Standalone allocation, archive and end-to-end fixtures pass; both legacy CLI entry points and readiness report use shared validation. No production writes.

The local snapshot consists of the relevant files fetched at the pinned main commit; full repository CI and production device tests are still required. Review identities, rights and attestations cannot be proven by schema tests. Do not commit private customer information, signatures, unredacted internal source documents, or personal information in this potentially public repository. Internal approval remains the normal route; pause high-risk matters outside internal competence.

## Next milestone

1. Confirm GitHub checks, branch compatibility, and preserved public pages/tool behavior before requesting merge.
2. Complete actual RK-0005 internal evidence review (including the separate traditional Chinese text and review), then obtain explicit owner release approval.
3. Gradually classify new assets, attach version-bound evidence and verify full legacy asset coverage. Do not backfill signoff from publication or list presence.
4. Complete wider five-language UI migration as a separately reviewed change.
