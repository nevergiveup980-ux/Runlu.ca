# RDE-005D · Private PULSE publishing projection candidate

Review only. Stacked after #693 (#685, #684, #683 still dependencies). No deployed Worker, PULSE page, Cloudflare binding, D1, cron, public route, production website, billing, or publication status changed.

## Source contract and known boundary

Reviewed the pinned repo's existing `.github/internal/pulse/global-footprint/README.md`, `integration.mjs`, `server.mjs`, and `geo/pulse-geo-contract.md`. Global Footprint uses a private exact delivery hostname and independent authorization layered behind the existing outer gate; GEO requires source revision, explicit unknowns and no private runtime integration before approval. The deployed private Worker itself and real account configuration have not been verified. Traffic preview PR #624 has source paths absent from the pinned branch; no attempt to access private endpoints.

All six candidate files reside under `.github/internal/pulse/publications/`, following the Global Footprint source isolation convention; actual publication exclusion and deployed host routing must be verified before activation. No existing integration imports this module.

## Projection and semantics

- Exact census git blob f87c5410fbda96512da7ee3ded2eb97c46adfb80 pinned; registry revision b426a36865d207556f31bfcf2f299d3d53d3f5af, census evidence source revision independently carried. A change to registry bytes requires explicit re-review and pin update, not automatic promotion.
- Deterministic read-only projection: 23 work/series records, 8 featured, 32 platform listing IDs (Apple 19, Google 12, Readmoo 1), 34 distinct URLs, 24 volume subrecords, 9 review issues, 17 source pages. Platform IDs are not distinct books or editions. Counts cannot be added across work, volume and platform dimensions.
- Publication-state counts are site evidence, not live distribution; current live availability, sales and revenue are null. No market data collected, no time series fabricated. Zero independently live-verified records describes evidence coverage, not number of published books.
- 5-language CSS-only preview; where no reviewed Traditional Chinese title exists, uses original English title. Issue-label translations are editorial summaries of source notes.
- Two proposed exact GET routes only. Default `enabled=false`, exact HTTPS delivery host, no query, explicit independently verified authorizer returning true, no mutations, private no-store/noindex headers, fail-closed on corrupt source. Route module is standalone: no real Access JWT, hostname, outer gate, deployment or private data ingestion tested.

## Local verification

Node 24, from root:

```sh
node --test .github/internal/pulse/publications/test.mjs
node .github/internal/pulse/publications/build-preview.mjs data/book-census-candidate.json RDE-005D-PULSE-Publications-Preview.html
```

23 local tests passed (counts, source hash, unknown-state preservation, deterministic generation, malformed/unsupported data, default-off, legacy path unchanged, wrong host, no writes, authorization failure, response headers). Browser/mobile behavior and actual production authorization remain unverified. No new workflow was enabled.

## Release gate

1. Accept prior book shelf and census candidates; reconcile publication evidence and approve updated source hash.
2. Independently locate canonical deployed private PULSE Worker; review actual source, Access JWT issuer/audience/owner, exact delivery host and outer gate, public-output exclusion and free-tier cost.
3. Confirm read-only private preview with owner-only Access, no changes to existing dashboard/API/analytics, no public export, no dynamic publishing or storage write. Verify five languages on iPhone and desktop.
4. Receive separate explicit approval for any deployment; keep disabled until authenticated read-only acceptance. Roll back by removing module integration / disabling route while preserving legacy Worker.
