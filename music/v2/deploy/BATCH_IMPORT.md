# Batch import follow-up — 2026-11-28

Root cause: the library already stored independent song records, but the file picker omitted `multiple` and submit handled only `files[0]`.

Changes: multi-file picker; sequential per-file validation/save; filename-derived titles for multi-file selection, existing title override for single file; independent UUID per record; per-file visible results. Bad files do not abort remaining imports or create fake success records. Existing V1/V2 records remain unchanged. Each saved card retains native playback and named download. No automatic next-song/continuous queue is introduced.

Free tests:
- Chromium and WebKit import/storage/metadata/download regression: two valid MP3s around one invalid file, per-file rejection, old V1 retained, separate V2, four unique IDs after reload, Unicode filename and byte-identical download, zero POST, no page errors — passed.
- Chromium optional playback-clock extension: FAILED waiting for currentTime > 0. Not counted as a playback pass. Default batch test is explicitly limited to import/metadata/download; optional clock assertion remains available with RUNLU_TEST_PLAYBACK=1. Existing playback tests are retained.
- Four-language static check 555 pages passed; Chromium language/dynamic-error regression passed; music Node tests 77/77 passed.
- Real iPhone file picker, listening and locked playback remain manual acceptance.

Reused existing preview project, deployment dpl_3dSixXfqMXVTy77qECNZNqv5g84k READY. Assigned existing music-only test alias:
https://runlu-music-iphone-preview.vercel.app/music-studio-v2.html
Immutable preview: https://runlu-music-iphone-preview-ecmucpmj0-runlu.vercel.app/music-studio-v2.html

Use the fixed alias for subsequent updates so browser local songs stay under the same origin. Local songs imported under the previous random preview hostname remain there and are not automatically transferable; use original files/downloads to import at the fixed entry. Cloud owner songs are unaffected. No database mutation, private audio upload, paid generation, new service/plan, main merge or runlu.ca deployment.

On iPhone Safari: open fixed entry, refresh, tap MP3 picker → Browse → Select (system UI wording varies), select several MP3s in Files and confirm. Tap Save MP3; check individual results and song cards, play each, download, refresh and replay. If the system picker provides no multi-select, repeated single imports still add independent songs. Record actual iOS/Safari results; do not clear site data without backups.
