# GEO-014C — isolated core five-language rollout

Start with About RUNLU, then Frontiers, then Home. Preserve existing four languages and canonical URLs. Use reviewed Traditional Chinese text, not automatic conversion. Keep the existing shared language script unchanged until its consumers and storage migration are audited. First build an isolated offline candidate; do not expose a fifth selector on production pages before runtime tests and owner approval.

Baseline About source blob: 555fcd1d68252635014a9a27ee587f5ee6d69149. Existing data-zh attribute occurrences: 40. These are not a semantic completeness metric. Audit unmarked visible strings, metadata, accessibility labels and dynamic footer links separately. Preserve historical review dates and declared facts; any factual correction requires separate evidence. Do not invent alternate URLs or hreflang. No PULSE, index, redirect or paid service changes.

Acceptance: all five languages, reload persistence, legacy four-language fallback, cross-page navigation, mobile portrait/landscape, keyboard accessibility, and rollback. Candidate facts remain review-only. No merge without explicit approval.
