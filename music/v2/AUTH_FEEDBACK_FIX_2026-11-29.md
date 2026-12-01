# Mobile signup/sign-in feedback repair — 2026-11-29

User reported no feedback after registration or sign-in. The deployed module loaded without JS errors in a WebKit/iPhone-parameter inspection. Two concrete UI weaknesses were identified: the status was above the full form and signup success did not reveal it; browser-native invalid-field UI could suppress submit without an application message. These findings do NOT by themselves establish whether the user's account was created or an email was delivered.

## Changes

- Status moved outside/AFTER the form, directly under Submit, so it stays visible even when the authenticated form hides. Final outcomes blur the keyboard field, focus/scroll to the result, and announce errors via role=alert/aria-live=assertive. Errors have clear contrast.
- novalidate is paired with explicit required-email, password, signup minimum-length and confirmation checks. Invalid input produces visible text and zero network requests; Supabase's server policy is unchanged.
- Buttons show creating/signing-in/sending and are locked during one request. Static Auth controls start disabled with a loading message until handlers finish initializing; blocked module load cannot leave a fake active submit button.
- Auth fetch AND JSON body read have a total 20-second foreground timer with independent Promise.race rejection and AbortController cancellation. No automatic retry. Timeout says the result is unconfirmed and asks the user to check email before manual sign-in; it does not pretend the server rolled back registration.
- Error details show only HTTP status and whitelisted Auth codes, never raw server messages, credentials, emails, tokens or request bodies.
- Pagehide invalidates an in-flight Auth attempt, clears local credentials/session and shows an unconfirmed-result message. Pageshow reveals it. A stale response cannot log the page back in, clear a newer attempt or auto-resend.

## Actual verification

Node music tests: 93/93 passed, including hung request, hung response body, normal/malformed Auth response, single invocation/abort/no retry. Chromium and WebKit mobile-viewport feedback tests passed: empty/short password errors, visible focused results, delayed signup/busy state, email-unconfirmed rejection, safe diagnostics, network failure, accelerated real client timeout, pagehide/pageshow stale response and blocked-script fallback. Auth was mocked; zero real mail/registration requests were sent. Consumer auth and free-job fixture regressions passed; 555-page language check passed.

An initial timeout test failed because Chromium's same-document navigation did not rerun an init-time timer patch; the harness now forces reload and asserts that patch is installed. Do not interpret that harness failure as proof of an actual iPhone AbortSignal defect. Product deadline helper is independently covered including response-body stalls.

Read-only lookup of the privately supplied account now confirms that the account exists, its email is confirmed, and a successful sign-in has been recorded. No email, user ID, timestamps, password material or tokens are included in this report. No account was changed. This does not establish that the current iPhone UI session succeeded or that a confirmation email was delivered. Prior health checks reported no notices.

No email confirmation was disabled, account manually confirmed, confirmation/reset resent, paid model called, new service configured or main/other RUNLU product changed. Existing private songs and local database schema are unchanged.

## Device acceptance and remaining diagnosis

Open the refreshed fixed music URL with a version query (same origin, preserves local songs):
https://runlu-music-iphone-preview.vercel.app/music-studio-v2.html?v=auth-feedback-1#cloud-library

First try sign-in, not repeated registration. After tapping Submit, expect a busy label, then visible result/error below the button. If email confirmation is required, check the mailbox/spam and verification link. If the request times out or page switches, the result is explicitly unconfirmed; do not assume registration failed or auto-repeat it. For a persistent error, expand the safe error-code details and report the code only. A new email address may be provided for a read-only account lookup; never send passwords, verification tokens/links or keys. Do not clear website data (local songs could be lost).

Real iPhone keyboard/viewport behavior and mail delivery remain unverified. Account existence and confirmation were separately checked read-only, not inferred from simulated tests.

READY deployment dpl_2cu46resYvtkTQMdUCvw8zs9ZefE, 22-file allowlist including the new client deadline module. HTTPS candidate feedback regression passed with mocked Auth. Fixed music alias updated. Prior tests checked text/flow but did not require the result to be inside the compact mobile viewport; the new test explicitly checks focus and bounds. Live alias WebKit empty-submit feedback was visible with zero POST requests; private task backend was ready and paid generation disabled. All three PR checks passed for implementation commit 8fd57957. Account existence, confirmation and prior sign-in are verified read-only; current device session and mail delivery remain unconfirmed.

## User-supplied iPhone acceptance evidence

The user supplied iPhone screenshots confirming receipt of the password-reset email, a successful password update on the account page, and a signed-in music preview showing the account's empty private library. This verifies that specific user-driven recovery/sign-in/empty-library flow. It does not establish general mail deliverability or test private-song playback, downloads, background playback, task submission or generation. No private account identifier or recovery link is included here.

Next manual check on the same preview: enter a song idea (or load the V2 duet example), choose Submit free integration task, expect a task ID and validated/no audio/no charge, then refresh, sign in again and choose Refresh or recover task. The ID must remain the same. Repeating an unchanged submission must reuse that ID. Do not clear website data. Do not transfer the original account's private V1 to the new account without explicit authorization.

Remaining creation work: prompt-to-lyrics support, provider/budget approval, single-call worker integration, verified MP3 publication into private storage, and automatic library/player handoff. The deployed task path still validates only; no finished V2 recording is claimed.
