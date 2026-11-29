# Lock-screen playback fix — 2026-11-28

User reported that music stops on lock. The exact device/OS cause is not yet established.

Identified risks and changes:
- Cloud audio previously streamed directly from a 60-second signed URL, while V1 lasts about 182 seconds. A later range request could encounter expiry. Playback now obtains authorization normally, fetches the complete MP3, validates type/nonzero size/50 MiB limit, and attaches an in-memory Blob URL. Signing TTL and owner/RLS controls are unchanged. MP3 is not automatically persisted or uploaded.
- Shared local/cloud media helper declares playback audio session when supported and supplies Media Session metadata, play/pause/seek handlers and position. Unsupported APIs are optional. No visibility-based pause, silent-audio loop, wake lock or background retry is added.
- Logout/session rejection/pagehide still stops private audio and revokes Blob URLs; OS controls and metadata are cleared. Closing/navigating away from the page is distinct from keeping it open while locked.

Tradeoffs: cloud playback waits for a complete download and consumes memory/bandwidth per load (maximum 50 MiB). Background behavior remains controlled by iOS; this is a targeted fix, not proof of real-device compatibility. Existing headless WebKit playback-clock failure is still open.

Acceptance on actual iPhone, using an approved accessible test build:
1. Keep Safari page open, load existing V1 and tap native Play. Note iOS/Safari version and URL/page.
2. Lock after 10 seconds; listen for at least 90 seconds (cross the former 60-second link lifetime), then through the song end.
3. Confirm lock-screen title, pause/resume and seeking. Unlock and verify progress/duration and download still work.
4. Repeat using the local saved copy. Confirm switching songs updates OS controls and logout removes the private track/controls.
5. If it stops, record elapsed time, whether lock-screen Play resumes, and whether the page was in Safari or an embedded app browser. Calls/other audio and closing the tab may interrupt playback normally.

No real iPhone test performed by Codex. No paid generation, schema/user-data changes, deployment or main merge.

References: https://supabase.com/docs/reference/javascript/file-buckets-createsignedurl ; https://developer.mozilla.org/en-US/docs/Web/API/Media_Session_API ; https://developer.mozilla.org/en-US/docs/Web/API/AudioSession/type

Actual free checks: music Node/job-contract 77/77 passed; Chromium mocked account regression passed including Blob source, seek to 90s with Storage unavailable/no extra Storage reads, named byte-identical MP3 download and cleared Media Session metadata on 401. Media helper controls/ownership and absent-API fallback passed. These are not device lock-screen tests.
