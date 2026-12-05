# PICK & PINCH v1.11 — Rules, quick start and four-language UI

Parent: v1.10.0-beta.1, official commit 9d827512a731081af3718a88591e42854255a1ea. This is a presentation update to the complete existing game, not a replacement engine.

## Player-facing changes

- A visible game introduction and three-step quick start before the board.
- A visible full-rules button before mode selection, with Pick and Pinch examples.
- Complete rules for movement, final-square captures, turn order, formations, elimination, safe shrinking, scores, hints, undo, draws, computer play and beta limitations.
- Chinese, English, French and Spanish selector. Introduction, rules, controls, accessible square labels, statuses, scores, history and confirmations use the selected language.
- Shares the existing runlu_site_language preference with the website. Explicit ?lang=zh/en/fr/es takes priority when loading a link.
- Changing language does not reset the board, undo history, selection, formation, mode, or pending computer reply. Undo does not revert the player's chosen language.
- Homepage card now accurately announces game/rules in four languages.

## Validation

The retained regression suites pass unchanged in their game assertions:
- test.cjs: 138,039 assertions.
- opening-test.cjs: 412,434 assertions; same 800-game opening results.
- release-test.cjs: 10,817 assertions; only its simplified selector mock was corrected to distinguish board-size buttons from localized elements.
- i18n-test.cjs: 423 assertions covering all four catalogs, placeholder consistency, static rules, dynamic win/draw/capture/shrink/elimination/history translation, game-state preservation, pending AI timer preservation, localized display and full-turn undo.
Total: 561,713 accumulated assertions, not that many independent test cases.

Native desktop Safari checks:
- English introduction, quick start, controls and board labels appeared correctly.
- Moved Red from (6,3) to (2,3); switched to French then Spanish. Both showed move 2, Blue to play, the moved Red stone, and the translated existing history.
- Expanded French rules, then switched to Spanish; both capture examples and all rule sections were present and the expanded panel stayed open.
- Separately opened Chinese and expanded the full rules, confirming the final-square, turn-based elimination and shrink explanations.
- Native menu selection required keyboard selection after opening; an initial menu click did not change the language. An accidental Safari Home shortcut navigated away from the test page; the Chinese check was performed in a fresh load, not misreported as continuation of that position.
- No claim of iPhone physical-device acceptance; the user-supplied photo shows the prior version, not a test of this update.

Homepage navigation and commerce guards passed. The pre-existing site-wide multilingual failures remain the same 13 unrelated Frontiers/VIEW issues; no new failures and no broad check disabled. The exact standalone game exclusion remains, with its own four-language test workflow.

## Recovery and scope

The existing v1.9 archive and v1.10 history remain untouched. version.json pairs this release with its exact HTML SHA-256. No paid service, AI API, account, analytics or hosting configuration was added. The game engine, local AI, formations, capture logic, shrinking and undo behavior are retained.
