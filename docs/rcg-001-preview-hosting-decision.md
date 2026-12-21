# Staged preview hosting decision
Observed Supabase organization plan: free; two active projects. Main candidate database measured 39,267,475 bytes, 74 public tables, no rcg_private schema. Actual billing quota and site-to-project mapping remain unverified.
Stage 1: isolated static UI preview, synthetic or empty history only, posting disabled, no production credentials, no public indexing. Verify existing hosting account, preview URL, access restrictions, deployment branch and zero incremental cost before publishing.
Stage 2: retain disposable PostgreSQL CI for real persistence, session and moderation tests.
Stage 3: hosted functional preview only after confirming separate database availability, billing, private access and explicit provisioning approval. Never use the health project or write synthetic records into production. No automatic upgrades.
No resource creation, DNS change, deployment, or production migration authorized by this decision. Static preview is not a live chat acceptance. Record actual provider limits and rollback procedure before deployment.
