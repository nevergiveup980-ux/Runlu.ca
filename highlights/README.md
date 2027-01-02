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
  Same-day ties favour variety, then use id. If the catalog cannot load, retain three static navigation links.

Run `node highlights/check.cjs && node highlights/test.cjs` before submitting.
To roll back, revert the milestone diff or the integration commit.
No upstream repository events or scheduled jobs are enabled by this change.

## RH-001B · Source checks at page load

Manual entries use a reviewed public catalog record. Registered books take
their release date from the published shelf. The knowledge guide and app cards
take translated titles from the public listing. The three app dates reflect
the site listing on December 29, not a claimed first release date. The App
Store link is checked in site markup only. THINK-5 requires its tool entry.
The documentary checks both watch links. The brand film and anthems require
both editions in their release switches. Other editorial rows use the catalog.
Tie-breaking favours varied sections and avoids repeating the two pinned films.

At most one additional request per distinct source per page load. Only same-site
public source text is read. Missing, changed or timed-out sources skip their own
cards. Check the diff on a markup change. Use a withdrawal record to suppress rediscovery. Public catalog bytes stay public even
when a card is hidden. For urgent removal withdraw the record and retire the target.
No project repository writes or publishing credentials are needed.

Run node highlights/sources.test.cjs and node highlights/integration.test.cjs
in addition to the checks above. The read-only PR job also runs an isolated
Chrome component test at two widths. This does not cover the full website.

## RH-001C · Automatic registration

Publish the marker only in reviewed public source markup. No second entry in
public.json is needed. The homepage computes the combined list on each load.
No branch, schedule, database or user session is written by the browser.
The read-only PR check lists derived IDs and dates in its job summary.

Each source must supply the public release date in Calgary and four titles.
Opt-in applies only to released works. Keep all pre-release data outside this
public site. Use the existing editorial catalog for a preview or archive override.

- Knowledge: one strict JSON line in GUIDES with status "published",
  homeApproved true and homeRelease "YYYY-MM-DD". See RK-0018.
- Book: published-book-feature section with id, data-home-approved="true",
  data-book-release, localized h3 and an Apple Books or Google Books link.
- App: app-release-card article with id, data-home-approved="true",
  data-home-release, localized h3, available state and matching Canadian Apple
  URL. Verify availability independently before setting the opt-in.
- Documentary: article with id matching the watch slug, data-home-approved="true",
  data-home-release, bilingual watch links and h2 translations using the existing
  span layout or data attributes.
- Music: in the public recordings array, add homeApproved and homeRelease on
  separate lines in the existing literal format to one cleared streaming version
  per workId. Only a supported local recording path is accepted.

See discover.test.cjs for fixtures. Formatting changes require a matching adapter
test. Unmarked old content is left alone. The catalog takes priority by id OR href.
For a derived work, withdraw using sync.cjs with publicApproved true, stage
"withdrawn", id and exact href. Retain the resulting minimal suppression record
until a reviewed restoration. For a manual work supply the id only with the same
stage and flag. Removing the source marker alone is reversible. Removing a manual
row without a suppression record can expose an opted-in source again.

Run node highlights/discover.test.cjs alongside the earlier checks.
