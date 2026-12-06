# ER-003 validation

Tested on 2026-12-06 against `main` at `2fbb423c5afa73bcd19d0ad6d6b45d1932ff58d2`. The repository tree, named development branches and PR search showed no earlier ER-003 implementation. This release candidate extends the Everyday Research generator and lists all three studies. The four supplied manuscripts retain their full narrative, nine numbered sections, two tables and research notes. References link directly to official guidance. The model fixture matches the attachment byte for byte.

## Test results

| Check | Observed result |
|---|---|
| `node scripts/check-everyday-research-expenses.mjs` | 8 projection fixtures, 4 audit fixtures, 2 default checks and 105 boundary and calculation assertions passed. Covered empty, negative, non-finite and extreme values, invalid periods and billing frequencies, mixed billing, all-cancel, zero, consolidation, recurring losses and one-time costs. |
| Standard projection | CAD 160 per month at 3% annual growth over 30 years produced CAD 91,344.80. Default 10-year projection at flat prices and 25% hypothetical reduction produced CAD 19,200.00, CAD 14,400.00 and a CAD 4,800.00 difference. |
| `node scripts/check-everyday-research.mjs` | ER-001 passed 6 fixtures and 14 boundary assertions. |
| `node scripts/check-everyday-research-archive.mjs` | ER-002 passed 8 fixtures and 86 additional assertions. |
| ER-001 and ER-002 browser regression | Chromium iPhone profile passed ER-001 recalculation and reset plus ER-002 capacity warning, memory-card preview and clear in all four languages. Existing study HTML and tool assets are unchanged. |
| Rebuild and repository checks | Pandoc 3.1.11.1 regenerated identical files. Node 24 syntax, diff whitespace, homepage paths and commerce guard passed. The site-wide localization checker returned the same 13 findings as the exact base, all in existing Frontiers drafts or VIEW 048–050. |
| SEO and internal links | Checked all 16 research pages for local links, canonical URLs, hreflang, Open Graph URLs and descriptions, and sitemap coverage. Checked all ER-003 title, language navigation and reference links across the generated editions. |

## Mobile and privacy

Chromium 154 and Playwright WebKit 26.5 both passed the four locales at 320 and 390 CSS px using an iPhone 13 profile, for 16 runs. Tests covered language switching, top and bottom return links, all three listings, page width, calculator boundaries and reset, mixed audit inputs, signed differences, add/remove/reset, clipboard readback in Chromium and keyboard paste in WebKit, manual selection fallback and byte-for-byte UTF-8 TXT export. A runtime request log showed zero requests during the input, editing, copy, download and reset sequence after page load. Synthetic identifiers were absent from request URLs and bodies. Browser storage contained only the existing site language preference, and audit rows were absent on re-entry. The ER-003 page sets `connect-src 'none'` and `form-action 'none'`. Data exports use local Blob URLs.

390 px Chromium iPhone-profile screenshots with synthetic data only.

- Article in [English](article-en.webp), [中文](article-zh.webp), [Français](article-fr.webp) and [Español](article-es.webp)
- Chinese [30-year projection](projection-zh.webp), [audit form](audit-zh.webp) and [signed audit results](results-zh.webp)

## Editorial and release checks

- Exact main-title searches on the base found no duplicate. Public searches for all four full title/subtitle combinations and selected section headings found no clear exact collision. This was a limited originality check.
- Canada's Competition Bureau supports the discussion of trials converting to subscriptions and advertised prices with omitted mandatory charges. The Financial Consumer Agency of Canada supports household budgeting and tracking expenses. [Subscription traps](https://competition-bureau.canada.ca/en/fraud-and-scams/tips-and-advice/subscription-traps) · [Drip pricing](https://competition-bureau.canada.ca/en/deceptive-marketing-practices/drip-pricing) · [Budgeting in English](https://www.canada.ca/en/financial-consumer-agency/services/make-budget.html) · [Budgeting in French](https://www.canada.ca/fr/agence-consommation-matiere-financiere/services/faire-budget.html)
- Four-language editorial and UI consistency were checked against the supplied material. Independent language review and legal clearance remain unverified. Physical iPhone Safari layout, system paste behavior and the Files download flow still need device verification. Production remains pending release approval.
