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

Only aggregate recent Auth/audit counts and health advisories were inspected; no raw account emails/credentials were read or changed. No health notices appeared. An exact account-status check is pending the user's new email (requested privately in conversation), or a newly visible safe error code. Aggregate counts are not proof that this particular account does/does not exist.

No email confirmation was disabled, account manually confirmed, confirmation/reset resent, paid model called, new service configured or main/other RUNLU product changed. Existing private songs and local database schema are unchanged.

## Device acceptance and remaining diagnosis

Open the refreshed fixed music URL with a version query (same origin, preserves local songs):
https://runlu-music-iphone-preview.vercel.app/music-studio-v2.html?v=auth-feedback-1#cloud-library

First try sign-in, not repeated registration. After tapping Submit, expect a busy label, then visible result/error below the button. If email confirmation is required, check the mailbox/spam and verification link. If the request times out or page switches, the result is explicitly unconfirmed; do not assume registration failed or auto-repeat it. For a persistent error, expand the safe error-code details and report the code only. A new email address may be provided for a read-only account lookup; never send passwords, verification tokens/links or keys. Do not clear website data (local songs could be lost).

Real iPhone keyboard/viewport behavior, actual account existence and mail delivery are not claimed verified by simulated tests. Deployment result appended after candidate checks.

READY deployment dpl_2cu46resYvtkTQMdUCvw8zs9ZefE, 22-file allowlist including the new client deadline module. HTTPS candidate feedback regression passed with mocked Auth. Fixed music alias updated. Prior tests checked text/flow but did not require the result to be inside the compact mobile viewport; the new test explicitly checks focus and bounds. User-specific registration/mail outcome is still unconfirmed pending email or error-code evidence.
