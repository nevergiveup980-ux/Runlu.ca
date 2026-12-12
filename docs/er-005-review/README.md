# ER-005 validation

Tested against `main` at `ea9d4fe10ff6a65bb67356166eb22d08c4b77593`. The repository, named development branches and PR search showed no prior ER-005 implementation. The four supplied manuscripts and research data are byte-for-byte copies of the delivery package. The new Traditional Chinese edition was translated and checked against the source for all nine sections, both tables, references, safety notes and model terminology. Independent human language review remains pending.

The study and its listing support five languages. The older studies retain their existing editions and routes. The new Traditional Chinese index links to their Simplified Chinese editions and identifies the link language, since Traditional Chinese versions of those studies were outside scope.

## Tested

| Check | Observed result |
|---|---|
| Attachment `python test_models.py` | All 22 original cases passed. |
| `node scripts/check-everyday-research-repair.mjs` | All 16 numeric benchmarks, six original boundary cases and 151 additional assertions passed against shipped JavaScript. Theoretical thresholds were 7.5 years and 62.5%. |
| Annual comparison | Confirmed CAD 192.50 for four repair years, CAD 161.25 for eight, and CAD 163.33 to replace at the default assumptions. Tested exact tie, signed difference, free repair and no economic threshold. |
| Risk comparison | Default expected cost CAD 850.00 versus direct replacement CAD 920.00. Confirmed certainty-only tie, greater than 100% threshold, all probabilities tie, only zero probability ties, and negative expected savings. |
| Mobile UI | Chromium and WebKit each passed all five languages at 320 and 390 CSS px with an iPhone 13 profile. The 20 runs covered keyboard and Tab order, localized decimal entry, reset, invalid input and stale-result clearing, positive and negative savings, page overflow, language switching and top and bottom navigation. |
| Local privacy | Used synthetic financial figures. Request logs showed zero requests during editing, validation and reset, and no marker in network URLs or bodies. The calculators stored no input, and revisiting restored defaults. A page CSP disables fetch-style connections and form submissions. |
| ER-001 through ER-004 | All four shipped numerical suites passed. Chromium mobile browser smoke passed in all four existing locales, including recalculation and reset, capacity warnings and memory card, expense projection and audit, and energy payback warning. The older study pages and calculator assets remain unchanged. |
| Build and SEO | Rebuild matched checked-in HTML. Checked local links, canonical URLs, hreflang, metadata and sitemap coverage across 26 research pages. Site-wide language, publication closure, homepage and commerce checks passed locally. |

## Screenshots

390 CSS px Chromium iPhone 13 emulation.

- Articles in [English](article-en.webp), [简体中文](article-zh.webp), [繁體中文](article-zh-Hant.webp), [Français](article-fr.webp) and [Español](article-es.webp)
- Traditional Chinese [annual cost comparison](annual-zh-Hant.webp) and [repair risk model](risk-zh-Hant.webp)

## Remaining checks

- The five main titles had no exact match in the tracked base. Public title search remains unverified because the cloud proxy denied access to the search endpoint.
- The three references are preserved in all editions. Direct URL checks were blocked by the cloud proxy, so external accessibility and the source claims remain to be independently confirmed. [Équiterre report](https://www.equiterre.org/en/resources/rapport-pour-des-appareils-electromenagers-et-electroniques-reparables-au-canada) · [ISED consultation](https://ised-isde.canada.ca/site/ised/en/right-repair-consultation) · [ISED consultation document](https://ised-isde.canada.ca/site/ised/en/right-repair-consultation-document)
- Physical iPhone Safari verification remains for production. There is no new service, external calculator dependency or fee. Merge and deployment require explicit approval.
