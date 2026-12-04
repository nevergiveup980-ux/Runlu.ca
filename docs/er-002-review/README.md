# ER-002 publication review

Reviewed on 2026-12-04 against `main` at `b7724903e8699c0139b176194e1730873f5ce6d9`. The existing ER-002 implementation was merged in [PR #526](https://github.com/nevergiveup980-ux/Runlu.ca/pull/526). The original ZIP includes four manuscripts, implementation instructions and the model fixture. The repository fixture matches the ZIP byte for byte. Compared with the ZIP, the base manuscripts already reflect the approved removal of the editorial-candidate labels and the approved memory-card rename. All four complete articles still have nine sections, two tables, research notes and the original references. This follow-up localizes the reference labels and adds a direct link to Apple's official Canadian price list.

## Checks run

| Check | Result |
|---|---|
| `node scripts/check-everyday-research-archive.mjs` | 8 supplied scenarios and 86 additional input and calculation assertions passed. Covers invalid, blank, negative, non-finite and extreme finite values, purchase timing, price escalation and capacity limits. |
| Default model | 2,000 GB, CAD 4,676.40 cloud, CAD 1,800.00 local and CAD 6,476.40 combined. The selected tier has no headroom. |
| `node scripts/check-everyday-research.mjs` | ER-001 passed 6 scenarios and 14 boundary assertions. |
| Pandoc 3.1.11.1 static rebuild | A second build reproduced every generated page byte for byte. |
| JavaScript syntax, `git diff --check`, homepage navigation and commerce guard | Passed. |
| Local links and metadata | All 12 research pages passed local target, canonical, hreflang and sitemap checks. |
| Chromium 154 with iPhone 13 emulation at 320 and 390 CSS px | 8 language and viewport combinations passed. Verified language switching, top and bottom returns, both study listings, no horizontal page overflow, over-capacity labels, equality warning, invalid inputs, planner reset, six editable fields, clipboard readback, manual-copy selection, UTF-8 TXT download, clear and no outbound requests during card actions. Entries were empty after leaving and reopening the page. Used synthetic text only. |
| Repository-wide multilingual check | 13 pre-existing findings reproduced on the exact base. Two findings each for five Frontiers drafts and a missing standard selector on VIEW 048, 049 and 050. The output was identical after the changes and contained no ER-002 findings. |

## References, price and title review

- Both Library of Congress articles resolved and support independent copies on different media, geographically separate storage, periodic checks and migration. [Digital photograph preservation](https://blogs.loc.gov/thesignal/2011/10/four-easy-tips-for-preserving-your-digital-photographs/) · [Personal digital storage Q&A](https://blogs.loc.gov/thesignal/2013/07/what-people-are-asking-about-personal-digital-archiving-part-2/)
- Apple confirms that deleting photos from iCloud.com also deletes them from devices with iCloud Photos enabled. The Canadian plan page and Apple Support price list both show 2 TB at CAD 12.99 per month. The drive price remains a modelling assumption. [iCloud Photos guide](https://support.apple.com/guide/icloud/delete-and-recover-photos-and-videos-mm08b49040b5/icloud) · [Apple Canada plans](https://www.apple.com/ca/icloud/) · [Official pricing](https://support.apple.com/en-ca/108047)
- No duplicate study title outside Everyday Research was found in tracked files on the base. External results confirm exact English and Spanish overlaps with Jo Spence's artwork and Rocío Bueno's workshop. A limited search did not establish another exact Chinese or French title. The approved titles are retained for the author's review. [MACBA collection](https://www.macba.cat/en/obra/r2825-beyond-the-family-album/) · [University of Alcalá programme](https://cultura.uah.es/export/sites/cultura/es/.galleries/Documentos/programa_culturaUAH_noviembre_2026.pdf#page=16)
- Fremantle Indonesia publicly uses New Family 100 for a television format. The previously approved RUNLU Family Memory Card name remains in all four languages, copied text and exported filename. This checks public usage and leaves trademark clearance unverified. [Fremantle Indonesia](https://fremantle.co.id/news/55)

## Mobile screenshots

390 CSS px in Chromium iPhone 13 emulation.

- Article opening in [English](article-en.webp), [中文](article-zh.webp), [Français](article-fr.webp) and [Español](article-es.webp)
- Chinese [Family Archive Planner](planner-zh.webp) and [Family Memory Card](card-zh.webp)

Physical iPhone Safari gestures, clipboard and Share or Files download handling remain untested in this review. Independent language review and explicit approval for release remain pending. This review made no production changes.
