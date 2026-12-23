# RDE-005A — RUNLU book registry (offline candidate)

Base snapshot: RDE-004A-R1, commit `18cff9a6b3c1fbccdc6ec68c78fa6324ec72eb26` (PR #683, not a production assertion).

## Scope and contract

`data/book-registry-candidate.json` is a seed inventory, not a publishing database. It maps eight homepage display cards and three additional catalog works with direct Apple or Google storefront links into 11 work IDs. It retains 21 distinct direct bookstore URLs, representing 20 platform edition identities (Google preview and Play URLs can refer to the same edition), and the ordered 41 catalog links. Cover paths and homepage localized copy are preserved from the reviewed snapshot. Work IDs distinguish works from platform edition identities. `listed_in_snapshot` means claimed by the source pages, not independently verified availability. Dates/prices are not inferred. Nonlocalized official titles may remain unchanged across locales rather than imply a translated edition.

Not covered: all historical editions, linked detail pages, Readmoo, local-language variants, unpublished work records, and PULSE's current implementation. Existing historical content is untouched. The source pages remain authoritative until migration is reviewed. This candidate does NOT generate pages, modify publication state, enable automation, change PULSE, or issue network requests. No production integration or fees.

## Offline audit

From the repository root (Python 3.10+; standard library only):

```sh
python scripts/audit-book-registry.py
python scripts/test-book-registry-audit.py data/book-registry-candidate.json index.html book/index.html
```

The audit detects differences in the ordered homepage cards, localization fields, link mapping, direct storefront inventory, canonical store IDs across works and all catalog hrefs. It flags inventory drift rather than automatically accepting it. It validates URL structure and source presence, not live connectivity or storefront status. New intentional registrations must update the candidate and the corresponding source snapshot together until generation is approved.

## Next gates

1. Merge/accept PR #683 independently; rebase this candidate and re-run checks against its approved base.
2. Census each linked detail page and published edition (including Readmoo) and resolve identities, official titles, cover assets, publication evidence, availability by platform/region, and confirmed dates. Preserve unknowns, distinguish work/edition/offer, and keep an explicit historical/unpublished inventory.
3. Demonstrate deterministic four-language static rendering of homepage and catalog in an isolated preview. Verify link and content parity; introduce a build-time guard for omitted or unregistered published works only after coverage is reviewed.
4. Inspect PULSE's actual data contract and implement a read-only publication summary projection in a separate candidate; no private data exposed or new service required.
5. Obtain explicit production approval before enabling any publishing or deployment integration.
