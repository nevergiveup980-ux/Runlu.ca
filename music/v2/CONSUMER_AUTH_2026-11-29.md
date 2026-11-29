# Consumer email accounts — 2026-11-29

## Delivered

Music preview now has a first-screen Sign in / Sign up link. The account section offers email sign-in, self-service registration with password confirmation and an eight-character client minimum, and password reset requests. Signed-in navigation changes to My account. Users provide their own email; no staff-created/internal account or invitation is required by the UI.

Existing Supabase identities remain compatible. No replacement Auth project, role migration, admin assignment or reassignment of private songs was performed. Registration sends only email/password with the existing publishable key; no owner IDs, role flags, server keys or entitlements. API ownership continues to derive from verified Auth JWTs, with existing owner RLS. Passwords and music-page session tokens are not persisted in localStorage; password/confirmation inputs clear after submission.

Registration confirmation and recovery reuse the fixed existing `https://runlu.ca/account.html` callback, already used by the shared account client. That page is not modified or deployed here. Users explicitly return to the studio and sign in after email verification/reset; there is no cross-origin token forwarding. Public reset feedback is generic and does not confirm whether an address exists. Rate limits, blocked public delivery, verification requirements, mismatched passwords and network failures have clear responses; no auto-retry.

Four interface languages cover labels/status/errors. Google/Apple buttons are not displayed as functional features because those providers are currently disabled. MFA enrollment/challenge is not implemented in the music preview; its pre-existing UI refusal remains. Full AAL/RLS enforcement and MFA support require separate security acceptance before a commercial claim.

## Actual checks and limits

- Read-only PUBLIC Auth settings: disable_signup=false, email provider=true, mailer_autoconfirm=false (verification remains required), anonymous sign-in=false, Google/Apple=false. No shared Auth configuration was changed.
- Chromium and WebKit mocked-Auth browser regression passed: own-email signup, mismatch rejection before network, email-confirmation gate, login/logout, canonical recovery redirect, generic reset feedback, single-request rate-limit handling, mail-delivery error, four languages, no stored credentials. No real accounts or emails were created.
- HTTPS candidate UI passed the same mocked-Auth flow. A mock of Auth is NOT a real registration/SMTP/confirmation-link acceptance test.
- Node music tests 90/90 pass; existing free-job HTTP fixture, creation and language regressions pass; 555-page language static check passes. Mobile account screenshot visually inspected; fake/empty fields only.
- Callback inspection: plain Python HTTP request returned 403, but Chromium returned 200, title RUNLU Account, recovery form present. This proves browser accessibility only, not a completed email recovery flow.
- Private task backend remained healthy (free=true, backend_ready=true, paid=false) during deployment checks. No V1/audio/user data updates, schema changes, new paid services or paid generation.

## Before public sale

Real registration email delivery, verification, existing-email behavior, expired links, reset emails/new-password login, real iPhone Safari and different-user HTTP isolation still require end-to-end acceptance. Do not call this a finished commercial account system based on mocks.

Public settings do not reveal whether custom SMTP is configured. If the project uses Supabase's built-in sender, delivery is restricted to organization team addresses and low rate limits. Verify existing SMTP with the owner before public release; reuse an existing provider if possible. No mail provider, DNS or paid plan was added here. Do not turn off confirmation to hide a delivery problem. Official reference: https://supabase.com/docs/guides/auth/auth-smtp . OAuth/Apple setup and any related credentials/costs remain a later approval.

## iPhone acceptance

At the fixed preview entry, refresh without clearing website data. Tap Sign in / Sign up. Existing customers can sign in directly. For a new account, use an email you control, enter/confirm a password, follow the verification email, return and sign in. Your cloud library must not contain another user's V1. Submit only a free validation task and confirm no generated song/charge is claimed. Sign out and verify private media/task details clear. Request a reset only for an email you control; open its link, change password, return to studio, verify the new password and rejection of the old one. Record iOS/Safari version and delivery/results. Never send passwords, mail-link tokens or keys in chat/screenshots.

## Files / deployment

Changed music HTML, cloud.mjs, music UI dictionary, studio.css, consumer browser test and free CI step. Shared account.html/runlu-account.js and other RUNLU apps remain unchanged. Deployment/verification details appended below after the candidate is accepted.

Final READY deployment: dpl_8BzWz6wdEUvTw7NgM5c1qGfgFe9P. Fixed music preview alias updated: https://runlu-music-iphone-preview.vercel.app/music-studio-v2.html . Final HTTPS consumer UI test passed with mocked Auth, including the first-screen navigation; no real accounts/emails created. Same origin preserves existing local songs.
