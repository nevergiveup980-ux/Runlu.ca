# GEO-013A — URL resilience policy

Scope: offline candidate development only. Three public alias candidates: /books.html -> /book/; /stories.html -> /notes.html; /notes/ -> /notes.html. Proposed permanent HTTP 301, subject to deployment provider and owner approval. Main repository inspection found no _redirects or wrangler.toml and no corresponding alias HTML files; destination files exist. Runtime routing, Workers and dashboard rules remain unverified.

Use explicit exact-path aliases only. Reject external destinations, private paths, traversal, encoded paths, wildcard rules, duplicate sources, chains and loops. Check existing source files, destination existence, canonical and index eligibility, and preservation of existing content routes including /notes/*.html. Preserve query behavior only after provider-specific verification. Generate candidate rules outside production routing configuration. Do not add aliases to canonical sitemaps or count redirects as accurate original AI citations.

No raw experiment evidence, private data, PULSE changes, paid services, production changes or automatic merge. Require independent preview and owner approval before activating routing. Preserve original experiment outcomes. Rollback must remove only the newly authorized rules.
