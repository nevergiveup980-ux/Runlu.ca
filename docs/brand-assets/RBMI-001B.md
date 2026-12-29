# RBMI-001B — Brand assets / RUNLU LEGACY 100 archive reservation

Founder accepted the independent candidate on 2026-12-29. This record preserves
the observed baseline, source provenance, and verified candidate identity.
It does not constitute a production release or new copyright claim.

- Baseline: `b8ad1629f49f4334fcf9ceb211de5b97bac0c8f7`.
- The reviewed candidate restores the English, Chinese and French Lost Meridian
  art from the pre-existing intact AVIF chunks, with a JPEG derived from the
  original English artwork for the historical URL and sharing metadata.
  The previous damaged JPEG is recoverable in Git and its byte-exact evidence
  was retained in the separate archival bundle. No new art was generated.
- The existing Spanish artwork is an explicitly temporary same-title historic
  SVG, not a recovered version of the matching flagship art. **RBMI-ES-001 is
  OPEN:** recover an authentic intact Spanish source from authorized archives;
  confirm provenance and SHA-256 before any replacement.
- The missing `/assets/runlu-hero.png` path receives an exact byte copy of
  `/runlu-hero.png`: 27 sharing metadata references and the homepage background
  retain their existing URLs. The root original is unchanged.
- Four cover-bearing/book landing pages receive share metadata using existing
  verified images. No published descriptions, dates, platform links, pricing,
  manuscript or translations changed.

The sibling JSON records before/after measurements and SHA-256 values. The
separate owner evidence bundle identified by its SHA-256 is the full baseline
and candidate patch record for future LEGACY 100 transfer. No private files,
credentials or unpublished manuscript contents are stored here.

## Repeatable health checks

Pillow 13.0.0 is pinned in the existing **Site integrity** workflow as an
additive gate (HTTPS requests are not needed for pull requests).
Run from the repository root:

```sh
python -m pip install --only-binary=:all: Pillow==13.0.0
python scripts/test-brand-assets.py
python scripts/check-brand-assets.py --output /tmp/brand-local.json
# After explicit production approval and deployment only:
python scripts/check-brand-assets.py --live --output /tmp/brand-live.json
```

Active same-origin raster references require strict full image decoding and
extension/format agreement; SVG uses XML verification. Live checks additionally
require HTTP 200 and image MIME. No retries, bounded requests (12 MiB per URL,
concurrency 5), other media hosts excluded. Inactive historical assets are
recorded separately; known inactive damaged source bytes are retained, not erased.
SVG rendering, platform cache refresh, and actual iPhone Safari are distinct
from Python checks. New correctly working assets are discovered automatically;
the current JSON is an audit baseline, not a permanent count requirement.

## Production acceptance (not authorized by this record)

1. Verify exact PR head, latest main, mergeability and all triggered CI.
2. After explicit founder approval only, merge and verify Pages deployment.
3. Verify both brand image aliases return 200 and exact equal SHA-256; verify
   restored JPEG MIME, complete decode and actual 300×450 size; verify OG and
   Twitter image URLs on the corrected landing page.
4. Run live audit against the deployed commit; review all failures separately
   from historical inactive records. Check four-language cover switching in
   desktop browser and iPhone Safari, no blank cover or lost publication data.
5. Verify homepage background and sample social preview metadata; external
   sharing platform caches may be delayed and are not guaranteed by HTTP 200.
6. Keep both baseline and candidate intact. Any rollback after deployment is a
   separate approved revert of this PR alone, not a destructive reset of main.
