# ER-004 validation

Validated against `main` at `4d2322ce933734d228960de37b51910c04b8711a`. The tracked files, named development branches and PR search showed no prior ER-004 implementation. The four supplied manuscripts were initially imported unchanged, and the numerical fixture matches the ZIP byte for byte. The release review updated only the two NRCan link destinations in each manuscript. Each generated edition contains all nine sections, both tables, research notes and four references. The shared generator, four indexes, metadata and sitemap include ER-004. ER-001 through ER-003 article and tool assets remain unchanged.

## Tests run

| Check | Observed result |
|---|---|
| Attachment `python test_models.py` | 23 Python reference cases passed. |
| `node scripts/check-everyday-research-energy.mjs` | All 23 fixtures and 207 additional assertions passed against the JavaScript loaded by the page. Coverage included blank and invalid inputs, negatives, NaN and infinity, extreme finite values, localized decimals, ranges and exact break-even. |
| Actual browser UI | Chromium 154 and Playwright WebKit 26.5 passed all 23 cases in all four languages at 320 and 390 CSS px in the iPhone 13 profile. The 16 combinations exercised 368 DOM fixture runs, plus keyboard entry and Tab order, localized comma and dot entry, validation and stale-result removal, reset, return navigation and horizontal-overflow checks. |
| Privacy | Used synthetic amounts. Each browser run monitored requests after page load while entering, modifying and resetting amounts. There were zero requests during the input sequence, no marker amounts in request URLs or bodies and no calculator values in web storage. Re-entry restored defaults. The site blocks fetch-style connections and form submissions via CSP for ER-004. |
| ER-001 through ER-003 | All three numerical suites passed. Chromium's four-language mobile regression passed ER-001 recalculation and reset, ER-002 capacity warnings and card preview/clear, and ER-003 projection, audit and TXT download/reset. ER-003 physical iPhone acceptance remains separately pending. |
| Rebuild and SEO | Pandoc 3.1.11.1 regenerated identical files. Syntax, whitespace, homepage paths and commerce guard passed. All 20 research pages passed internal link, canonical, hreflang, Open Graph and sitemap checks. |
| Existing repository checks | Exact-base comparison reproduced the same 13 site-wide language findings and the VIEW 048 missing-evidence error. Both are unrelated to ER-004. |

Examples confirmed in the UI include the default CAD 260 revised bill, CAD 40 monthly savings and 13.33% total bill reduction, CAD 394.20 standby cost over ten years, and the default payback of about 2.17 years. A one-year service life shows the over-life warning and a CAD 43.21 loss. A zero bill marks the percentage as not applicable. Zero or negative annual net savings show that there is no payback, and an investment of zero with positive annual savings shows that no upfront investment is needed.

Inputs use ungrouped decimals and display results using the page's locale. Household scenario bounds are CAD 1,000,000 per amount, 100,000 W, CAD 100/kWh and 1 to 30 whole years. Currency rounds for display. A floating-point cancellation within arithmetic precision is treated as zero, and signed losses remain visible. No chart was added.

## Mobile screenshots

390 CSS px Chromium iPhone 13 emulation, with synthetic data only.

- Article opening in [English](article-en.webp), [中文](article-zh.webp), [Français](article-fr.webp) and [Español](article-es.webp)
- Chinese [household energy analyzer](bill-zh.webp), [standby calculator](standby-zh.webp), [payback analyzer](payback-zh.webp) and [payback beyond service life](over-life-zh.webp)

## Editorial review and outstanding items

- The base contains no duplicate main title. Limited public searches for the four main titles, the full title/subtitle pairs and selected phrases returned no clear equivalent publication. This search gives no legal clearance. The four editions and their safety wording were checked against the source. Independent language review is pending.
- The Alberta Utilities Consumer Advocate FAQ and comparison tool opened and supported the distinction between billing components and comparisons across plans. The model's rates and costs remain hypothetical. [UCA FAQ](https://ucahelps.alberta.ca/residential/faq/) · [UCA Cost Comparison Tool](https://ucahelps.alberta.ca/cost-comparison-tool/)
- The two supplied Natural Resources Canada URLs presented a JavaScript verification page to the search reader. Both corresponding NRCan-hosted copies returned the full articles and substantiate standby consumption and the maintenance guidance. The release review rechecked the canonical URLs and published the verified official hosted copies as the two link destinations. The UCA links are unchanged. [Standby power](https://prod-natural-resources.azure.cloud.nrcan-rncan.gc.ca/energy-efficiency/product-energy-ratings/standby-power-smart-devices) · [Heating and cooling maintenance](https://prod-natural-resources.azure.cloud.nrcan-rncan.gc.ca/stories/spotlight-energy-efficiency/guide-maintaining-your-home-heating-cooling-system)
- A physical iPhone Safari pass remains outstanding. The local WebKit checks used device emulation. Production awaits explicit merge and deployment approval.
