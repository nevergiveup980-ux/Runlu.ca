# RDE-005E — registration review candidate

Offline, private candidate stacked on RDE-005D. No route, production binding, scheduled task, automatic registry write or storefront visit. PULSE and the public catalogue are unchanged. Source is pinned to the RDE-005D census Git blob. New sources require explicit review and a new pin.

Four intake operations are supported: new work, new edition, new platform listing, and alternate URL for an existing platform identifier. Existing work titles are immutable in this workflow. New work labels require EN/ZH/FR/ES; ZH-TW optional. UI labels are Chinese only in this prototype; book edition language is independent of UI language. Edition references are proposed identifiers, not authoritative edition records. Evidence references and live storefront claims need independent human checking. Structural validity never authorizes publication or mutation. Synthetic test records are not catalogue entries.

Run from repository root (Node 22+):
```sh
node --test .github/internal/pulse/publications/intake/test.mjs data/book-census-candidate.json
node .github/internal/pulse/publications/intake/build-preview.mjs data/book-census-candidate.json RDE-005E-Registration-Preview.html
node .github/internal/pulse/publications/intake/intake.mjs data/book-census-candidate.json proposal.json RDE-005E-Review-Report.json
```

CLI output is create-only; exit 2 indicates a blocked proposal. The preview shares the same gate, can export a JSON proposal after structural validation, and has no external resources. Explicit owner approval and independent evidence review are required before a separate registry change. Browser/device acceptance remains outstanding.
