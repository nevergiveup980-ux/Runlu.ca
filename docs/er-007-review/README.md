# ER-007 validation

Base `main`: `7fc59eddf90822eb605477439fb142ac955e993f`. Repository, named remote branches and PR searches found no prior ER-007 and no ER-006 implementation. All five manuscripts and the numerical fixture match the ZIP byte for byte. Rendering keeps all nine sections, the four-line poem, research notes and both DOI links. The models are hypothetical and the observation protocol supplies no household dataset.

## Checks run

| Check | Observed result |
|---|---|
| Attachment `python test_models.py` | 32 of 32 cases passed. |
| `node scripts/check-everyday-research-space.mjs` | 32 original cases and 130 additional assertions passed against the shipped module. Covered zero and negative cash net, no payback, immediate payback, bad bounds, blanks and overflow, record validation, Excel formula-prefix protection and CSV quoting. |
| Analyzer | The example displays CAD 7,500 in space allocation, CAD 6,200 net cash and 65 hours, with CAD 1,625 in separate time valuation. Automatic housing expense savings are zero. Measured floor area is entered separately, with a single consistent unit. The journal never sums or transfers item footprints to the analyzer. |
| Browser | Chromium and Playwright WebKit with the iPhone 13 profile tested 320 and 390 CSS pixels across five languages. All 20 runs passed, exercising 640 original UI fixtures. Each run checked 32 UI fixtures, analyzer reset/validation, keyboard entry, a signed negative cash net, 100-item handling where applicable, localized journal editing, category/status filters, HTML-as-text, clear cancellation/confirmation and both UTF-8 exports. |
| Storage and privacy | With synthetic inputs, observed zero requests during editing, model calculation, exports and reset. Both engines exercised optional persistence on reload, a simulated quota failure, 100-record cap and editing at capacity. Chromium separately tested blocked storage and malformed saved JSON. The UI stays usable without storage. Site CSP disables connections and form submissions. |
| Regressions | ER-001 through ER-005 numerical suites and Chromium language-edition/tool/return-link smoke passed. Existing study pages did not change. ER-006 regression could not run because the base contains no ER-006 page or test. |
| Build and SEO | Pandoc rebuild reproduced the generated files. Checked all 31 research pages for local targets, canonical URLs, language metadata, Open Graph and sitemap coverage. Site-wide language, publication closure, homepage and commerce checks passed locally. |

## Mobile screenshots

390 CSS px Chromium iPhone 13 emulation with synthetic inputs.

- Article in [English](article-en.webp), [简体中文](article-zh.webp), [繁體中文](article-zh-Hant.webp), [Français](article-fr.webp) and [Español](article-es.webp)
- Traditional Chinese [analyzer results](analyzer-zh-Hant.webp) and [observation journal](journal-zh-Hant.webp)

## Remaining checks

- The five supplied main titles have no exact match in the tracked base. Public title and poem originality checks remain open because the cloud proxy returned HTTP 403 for public search. No clearance is claimed.
- Both supplied DOI references are preserved in every language. The cloud proxy returned HTTP 403 for DOI resolution and Crossref metadata, so publisher metadata, accessibility and claim support remain to be verified before release. [2016 DOI](https://doi.org/10.1016/j.jenvp.2016.03.003) · [2021 DOI](https://doi.org/10.1016/j.jenvp.2021.101553)
- Physical iPhone Safari acceptance and independent editorial review remain pending. The two browser tests used device emulation. There are no new service dependencies, fees or APIs. The branch awaits explicit merge and deployment approval.
