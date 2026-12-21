# GEO-005B — public crawler reference
Review date: 2026-12-20. Advisory only; no runtime allowlist.
Sources: https://developers.cloudflare.com/ai-crawl-control/reference/bots/ ; https://namedyet.com/learn/guides/ai-crawlers-robots-txt ; https://iplens.io/docs/ai-search-bot-verification
| Operator | Search | Training or use control | User retrieval |
|---|---|---|---|
| OpenAI | OAI-SearchBot | GPTBot | ChatGPT-User |
| Anthropic | Claude-SearchBot | ClaudeBot | Claude-User |
| Perplexity | PerplexityBot | No separate documented training crawler in reviewed sources | Perplexity-User |
| Google | Googlebot | Google-Extended (control token, not HTTP crawler) | Google-Agent |
| Microsoft | bingbot | Further review | Further review |

Preserve existing permissions. Search discovery and training policy are independent owner decisions. User-triggered retrieval may not obey robots directives. Verify claimed identity against current provider-published mechanisms before any runtime exception. Never bypass authorization. No static IP allowlist or edge changes. Provider-specific primary documentation and live verification remain pending. No claim of actual traffic or citations.
