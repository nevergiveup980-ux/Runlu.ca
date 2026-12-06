# RUNLU GOMOKU · RHG-013B · V0.2
Free-style 15×15 Gomoku. Open index.html in a JavaScript-enabled browser. No external API. AI plays white. The embedded engine is generated from engine.mjs (export keywords removed).

AI: all levels prioritize immediate wins and blocks; easy selects among eight ranked moves, normal uses five-cell windows and open ends, advanced searches own move, opponent reply and own response with limited candidate widths (12/7/3), prioritizing double winning threats. This is selective search, not exhaustive or expert-strength. The search runs synchronously; iPhone performance has not been measured.

Tests: node test.mjs; node tactical.test.mjs. Browser interaction, shared site language preference, tutorials and production integration remain pending. No GitHub or deployment changes.

## V0.3 / RHG-013C
Six interactive tactical lessons, localized in English, Chinese, French and Spanish. Lessons retain the current game history and suspend the AI timer. Correct moves use the existing engine. `node lessons.test.mjs` checks lesson setup and accepted moves. Synthetic lesson positions are not complete historical game records. Browser/device verification and shared site language integration remain pending.
