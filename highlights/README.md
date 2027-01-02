# RH-001A · Public milestones

The homepage reads public.json on page load. Source projects remain authoritative.
Only an already public milestone belongs in this directory. Never put embargoed
titles, draft URLs, approvals, notes, keys or internal project data here.
Dates and hidden HTML provide no access control.

## Release job contract

Run from the site root with Node 20+ in a clean branch after adding the target page.
Pass one JSON record on stdin to `node highlights/sync.cjs`.
Use the shape of a public.json row with the additional boolean publicApproved set
to true by the upstream release process. This flag is an assertion, not authentication.
Review the catalog diff alongside the release and use the existing review/merge process.
No bot writes to main. Serialize updates, rebase before merging, and verify live
links and store availability separately. The check below only verifies local paths.

- Keep id stable across versions. Provide titles in English, simplified Chinese,
  French and Spanish. Date is the public milestone day in Calgary, not a build date.
- Research, private tests, pending review and pauses produce no event. An existing
  public version stays visible until explicitly retired.
- Use preview only for an accessible public trial. Use released for a published
  work or verified store availability, updated for a material public revision.
- Book and media jobs must verify the public landing page and release gate.
  App jobs must verify the store listing. Link a public site page, never a private build.
- Optional until is the first archive day. Archived links must stay public.
  To remove a card, send only id, stage set to withdrawn and publicApproved true.
  Removal does not delete a target or its Git history. Do not replay removed events.
- On load, show six most recent eligible records and move overflow to Earlier work.
  Ties use id. If the catalog cannot load, retain three static navigation links.

Run `node highlights/check.cjs && node highlights/test.cjs` before submitting.
To roll back, revert the milestone diff or the integration commit.
No upstream repository events or scheduled jobs are enabled by this change.
