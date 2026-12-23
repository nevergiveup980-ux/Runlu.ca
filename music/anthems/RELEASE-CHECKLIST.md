# RUNLU Founding Anthems · publication gate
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

## Five-language metadata and future expansion
The adjacent release-metadata.template.json is an inert planning document,
not a runtime asset or structured-data source. It contains the two formal
titles, original recording languages and five interface-language descriptions.
The durations come from the privately verified original films. Null URLs and publication date are intentional; do not invent values.
After verification and approval fill them with actual public watch/media
URLs, stable original-frame thumbnails, actual publication date; recheck the verified ISO-8601 duration against the final public bytes. Use the verified fields for VideoObject, localized
title/description, Open Graph and video sitemap entries. Do not mark the
interface locales as recording languages. Preserve the exact formal titles.
For a later work, add a distinct stable edition ID and its own actual metadata;
the runtime gate denies playback unless all displayed edition IDs are unique
and all have valid approved public assets.

## Private review
The owner-only preview is built and delivered separately, with local-media
controls or embedded review excerpts; those controls and engineering
instructions do not belong to the formal visitor page. Preserve the separate
five-language and physical iPhone acceptance evidence.
The formal candidate retains its noindex directive, hides all media and
discovery entries, and has no public media load until explicit release.
Native controls provide fullscreen on supporting browsers.

## Private PULSE plan (not implemented)
On public release, subject to separate approval, emit aggregate click-to-play
and completed-play events for approved public edition IDs. Count explicit
starts, not initial page views, distinguish media type and interface language,
avoid visitor identity collection, retain only aggregate data, and preserve
the existing PULSE private authentication. No analytics endpoint, storage,
network request, or production PULSE change is included here.
