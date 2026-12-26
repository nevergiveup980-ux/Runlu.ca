# RDE-005C — isolated book-shelf generator

Base: RDE-005B e9b264b507fd5ba634e4cbbf24f4dffc3aab05be, stacked behind #685, #684 and #683 (all still drafts). Do not merge or deploy this candidate independently.

Generate an independent preview from the existing 005A homepage seed and 005B census (no production file writes). The generator keeps the 8 featured records in order, all original homepage card hrefs/labels and the 23 census work/series records with all 34 distinct storefront URLs. Status labels distinguish website claims, no direct link, link-only, conflicting evidence, completion and unpublished. Those labels do not verify current availability. Existing site details remain linked; full historic copy, navigation and every original catalog link have not been migrated. No automatic publication, PULSE changes or paid services.

Four interface languages (en/zh/fr/es), CSS-only native radio switch, responsive grid, no external resources in embedded mode, noindex. The output uses real repository cover images only; 14 exact Git blobs were fetched, 13 decoded, 12 distinct covers selected (one alternate Chinese cover retained in manifest but not chosen). The Lost Meridian source JPEG hash matched, but Pillow rejected its stream; text card only. Missing/unsupported SVG or unconfirmed image references remain text cards. No fabricated cover.

## Run from repo root

```sh
python scripts/generate-book-shelf.py --embed --output RDE-005C-Book-Shelf-Preview.html
python scripts/test-book-shelf.py RDE-005C-Book-Shelf-Preview.html data/book-census-candidate.json data/book-registry-candidate.json data/book-shelf-cover-manifest.json .
```

Python 3.10+ and Pillow with WebP support for embed mode. The script rejects filenames other than the independent preview filename. It verifies exact cover Git blob SHA before thumbnail generation. Non-embedded mode references public website assets and is not an offline preview.

12 local static test groups passed, including five distinct fail-closed mutations, exact URL/order and state ownership, decoded cover thumbnails, deterministic output, all four language controls and no external resource loading by markup. Chromium executable unavailable in the current environment, so no browser or real-device behavior is claimed. iPhone/Mac visual test and link navigation required, including the live storefront status (previously unverified).

Before production: reconcile missing publisher evidence, confirm full site-content parity and layout, review merge dependencies and CI, obtain explicit owner approval. Only then consider replacing the live homepage or catalog and separately implementing a read-only PULSE data projection.
