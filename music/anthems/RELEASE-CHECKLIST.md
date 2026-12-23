# RA-PUB-001A · publication gate
This page is an unpublished candidate. No film, recording, original poster,
private URL, VideoObject, canonical URL, sitemap entry, or social metadata
has been activated. The three discovery links are hidden by design.
The final approval is a separate owner decision, not this PR's acceptance.

## VSE-002 release integration (deferred)
After owner release authorization, verify public distribution rights, byte
hashes, actual public delivery capacity and the final public content URLs.
Reuse the current video delivery origin and the VSE-002 watch page pattern:
dedicated watch URL per edition, stable thumbnail derived from the exact
film, self-canonical, localized descriptions, VideoObject with verified name,
description, thumbnailUrl, uploadDate, ISO 8601 duration and contentUrl.
Link both watch pages from this collection and register them in the existing
video inventory/sitemap, preserving the six published entries. Update the
VSE source count checks to require the two additions rather than weakening
the existing checks. Run actual HTTP range and playback tests before activation.
Remove noindex and expose discovery links only as part of that separate
approved release. Never place a private archive URL or signed URL in public code.

## Private review
Save index.html, anthems.css, release.js and anthems.js alongside one another
and open the HTML from local files; the local picker never uploads selected
files. Select the verified original MP4, audio derivative, and frame-based
poster from the private media package. Language preference uses the existing shared RUNLU language script, standard selector and
RUNLU shared key; Traditional Chinese is scoped to the ant­hems page, without
introducing an incompatible global language code. A downloadable standalone
preview can inline these source files. The public candidate has no selectors,
no source URL and no media network requests. Native controls provide fullscreen
on supporting browsers. Physical iPhone acceptance remains separate.

## Private PULSE plan (not implemented)
On public release, subject to separate approval, emit aggregate click-to-play
and completed-play events for approved public edition IDs. Count explicit
starts, not initial page views, distinguish media type and interface language,
avoid visitor identity collection, retain only aggregate data, and preserve
the existing PULSE private authentication. No analytics endpoint, storage,
network request, or production PULSE change is included here.
