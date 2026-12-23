# RDE-005B — Book and edition census (offline candidate)

Base: RDE-005A commit `508cf235bea0b68af0d07161c53b49dc357bd120`, itself dependent on unreleased PR #683. No source pages or PULSE changed.

## Evidence scope

17 exact Git blob SHAs: homepage, catalog, and 15 catalog-linked book detail pages. The file `data/book-census-candidate.json` inventories 23 work/series records, 34 unique direct storefront URLs (32 platform-specific listing IDs, **not** 32 distinct book editions), 24 volume-level subrecords across three series, and known image references. A work may have several store IDs and editions. A web-language preview is not a published edition. Some language fields remain unknown; image references have not been independently fetched. Titles/notes and record ownership were manually mapped from the source pages. No commercial status has been live verified in this stage; a targeted public search for missing listings yielded no reliable results. This is not an exhaustive census of all repository paths or the author's private publishing records.

| State | Count |
|---|---:|
| Website publication claim with direct storefront link(s) | 15 |
| Website publication claim without storefront link | 3 |
| Storefront link only, no explicit publication claim in scoped source | 1 |
| Publication evidence conflict/gap | 1 |
| Completed, storefront publication unconfirmed | 2 |
| Explicitly unpublished in source | 1 |

The source pages are unchanged; the 005A seed remains intact. The newer candidate is not connected to production or PULSE.

## Issues requiring evidence

- My Name Was Missing from the Will, The Lie Closest to You, A Report Without Lies: publication claims without direct links. Do not synthesize IDs or infer current store availability.
- The Tomorrow Protocol: catalog claims 14-volume Apple publication, detail confirms completed series but contains no storefront IDs. All 14 individual volume states remain unconfirmed.
- The Lost Meridian: an English 210-chapter standalone differs from five Chinese volumes. Catalog reports I–IV available and V passed review; no individual links. Do not count review as available.
- What We Left Unsaid That Year: Traditional Chinese Readmoo review passed, direct listing and sale status unconfirmed.
- The Universe Within Us: detail clarifies English is not on Readmoo; Chinese is. Preserve platform/edition distinction.
- All the Evidence Was There: direct Apple link, no explicit publication claim in scoped detail body/catalog row.
- The Ninth Trace: scoped source lists Book I and II; reconcile other volumes against author-approved evidence before adding.

## Run (Python 3.10+, stdlib, offline)

```
python scripts/audit-book-census.py
python scripts/test-book-census.py data/book-census-candidate.json .
```

Audit checks exact source hashes, all direct URL inventories, per-offer source attribution, ID uniqueness, site-vs-live states, and series membership counts. 15 local cases (baseline, 13 negative mutations, one platform-parser case) passed using the exact source snapshot. It cannot independently prove publication claims, check storefront links online or adjudicate editorial status conflicts. No new workflow enabled.

Next: reconcile evidence gaps from publisher records and confirm status; build static homepage/catalog rendering only after coverage and content parity are reviewed. Keep candidate read-only and avoid adding services or production costs.
