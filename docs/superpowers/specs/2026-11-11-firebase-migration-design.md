# PantryChef Firebase migration

Status: approved by user; implementation and allowlisted cloud import verified on 2026-11-11.

## Intent and scope

Replace runtime SQLite/Prisma storage and custom password authentication with Cloud Firestore Standard and Firebase Authentication in project `pantrychef-ai-e4428`. Keep the existing Next.js app, taste direction, ingredient-tag behaviour, recipe validation and server-side Gemini adapter. The user selected both Firebase database and login and completed the console setup and web registration.

No deployment, billing upgrade, Analytics, Storage, phone auth, Google login, or additional product features are included. Stay within the current Spark-compatible architecture. Do not link a billing account.

## Approaches

1. Browser Auth plus Firestore through Next.js route handlers (recommended earlier in the conversation): preserves the current server ownership boundaries and keeps validated AI writes on the server. Requires Admin credentials and server session verification.
2. Browser Auth and direct browser Firestore access: useful for realtime/offline clients, but introduces a second write-validation boundary and requires more client/rules restructuring.

Proceed with the recommended server-access architecture; the user continued setup after this recommendation. This is the builder's concrete architecture proposal, not a request to change the visual design.

## Configuration and secrets

Use the supplied web configuration for browser Firebase initialization. Only public Firebase web configuration may use NEXT_PUBLIC variables. Analytics measurement ID is unused.

The user supplied a local service-account file in Downloads. Reference its absolute path through GOOGLE_APPLICATION_CREDENTIALS in the ignored local .env. Never copy the file, print its contents, add it to Git, expose it in browser code, or return credential errors verbatim. Confirm the credential project ID matches `pantrychef-ai-e4428` without printing private fields. Keep Gemini key/model configuration server-only and unchanged.

Admin initialization is lazy and server-only so builds do not require live credentials or contact Firebase. Use one initialized Admin app per process.

## Login and sessions

Use Firebase browser email/password authentication with in-memory persistence. Registration creates the Firebase user and updates the display name. Login uses Firebase's password authentication. Exchange the ID token with Next.js for a seven-day httpOnly, SameSite=Lax session cookie. Use Secure cookies for HTTPS; support the existing local HTTP development preview explicitly without weakening deployed HTTPS behaviour.

Session exchange verifies the ID token, project, recent auth_time (within five minutes), and double-submit CSRF token plus same-origin checks. Provision the profile from the verified UID and Auth user record; never accept a client-selected owner ID or email as identity. Clear browser auth persistence after exchange. Provide retry for a profile/session failure after Auth registration so the user can recover by signing in; do not delete an Auth user on a transient Firestore failure.

getSessionUser verifies the Firebase session cookie with revocation checking and reads the matching profile. Missing/expired/revoked/deleted identities return unauthenticated. Unavailable services show a safe retryable error instead of pretending the account is absent. Private pages redirect anonymous users to /login; private APIs return 401. Logout clears the cookie; whether to revoke all devices is left to the builder (default: current browser logout only).

Existing custom session cookies stop working after cutover; users must sign in again. Retire password-handling API routes so no custom bcrypt login remains active. Replace tests tied to those old contracts rather than leaving obsolete tests failing.

## Firestore model and access

Use Firebase UID strings throughout user identity and Firestore recipe IDs as strings in RecipeDetail.

- users/{uid}: displayName, email, language, createdAt and optional legacyUserId. No password hash.
- users/{uid}/recipes/{recipeId}: validated recipe output, preferences, servings, language, generation mode and createdAt. Ingredients, ordered steps and tips are embedded arrays. One recipe is saved as one atomic document after schema/constraint validation.
- users/{uid}/pantry/{itemId}: reserved migration destination for any existing pantry rows; retain display name and normalized name.
- users/{uid}/favourites/{recipeId}: reserved migration destination for existing favourites.

No pantry/favourites browsing features are added in this migration. Runtime recipe saves use the authenticated UID path exclusively. Preserve newest-first retrieval capability without introducing a new history page in this scope.

Firestore browser rules remain deny-all because browser database access is not used. Admin SDK bypasses rules, so authenticated route/service ownership enforcement is mandatory. Never trust an owner supplied in JSON. Keep the production-mode rule configuration and record any future rules deployment explicitly.

## Existing local data

Preserve SQLite and migrations as a rollback source; do not delete local users or recipes. Back up the SQLite database using SQLite's backup mechanism before migration.

Create a migration utility with dry-run as its default and an explicit apply flag. Only the remaining real account `adam@gmail.com` is allowlisted for the initial import. Never infer real users merely by excluding common test prefixes. Discover its ID at execution time and use a deterministic UID `legacy-{id}`. Import its bcrypt hash with Firebase Admin BCRYPT import so no plaintext password is needed. Do not mark the imported email verified unless there is evidence of verification.

Import that account's profile, recipes, pantry and favourites with deterministic IDs and correct ownership. Preserve original timestamps, ordering, generation constraints and recipe-parent relationships. Report counts only, never password hashes. Re-running must not overwrite a conflicting remote account or document. If the email already belongs to a different UID, stop and report the conflict; never merge or overwrite it automatically. Existing matching imports are verified and skipped; a mismatch stops the import. Validate source JSON/output before writing recipes; report malformed source records without silently dropping them.

Authentication and Firestore have no shared transaction. Keep resumable per-record progress and deterministic IDs; partial failure must be visible and rerunnable, never reported as success. Verify all imported counts and ownership before switching runtime configuration to Firebase. Do not run destructive cloud cleanup during verification. Remove only test accounts/documents created by an explicitly scoped live smoke test.

## Verification and rollout

1. Baseline the existing 18-test suite and retain ingredient comma-splitting tests.
2. Test token/session rejection, project mismatch, CSRF, expiry/revocation, safe configuration errors, profile provisioning failure recovery, and anonymous API denial using isolated adapter doubles or emulators. Automated tests must not import real users or contact production Firebase by default.
3. Test Firestore recipe writes with the correct UID path, string IDs, invalid-output rejection, and no cross-user access. Keep recipe provider retry/constraint tests.
4. Test migration dry-run, explicit allowlist, bcrypt import arguments, conflict refusal, interrupted/resumed imports and timestamp/count preservation.
5. Build without live Firebase access; inspect the client bundle for server credentials.
6. With the supplied credentials, perform scoped connection reads, then execute the allowlisted import and verify the result. The user's request to connect Firebase and preserve the account authorizes this scoped migration; it does not authorize unrelated cloud changes or importing automated test users.
7. Verify browser registration/login/logout and private-page denial against the selected Firebase project using a uniquely identified temporary account. Clean up only that test account and its documents.
8. Run the production app on localhost:3100, preserve responsive screens and reduced motion, and report actual live checks separately from mocked tests. Live Gemini generation is still dependent on its separately configured key/model.

## Builder decisions and rollback

Use the existing worktree and preserve its uncommitted feature changes. Select SDK versions compatible with its Node 22.23.4 runtime and Next 15.5 after checking current package requirements. Use the existing inline execution workflow. The implementation plan will give exact file boundaries and tests.

Keep the SQLite fallback code and tests available behind an explicit storage/auth backend selection until the cloud import and smoke checks pass. After cutover, the local runtime selects Firebase; missing credentials must fail safely, never silently write to SQLite. Retaining old local data is rollback preparation, not an active dual-write system. Clearly label which backend is active.

This document supersedes the original spec's local-only/no-database-service constraint only for Firebase storage and authentication. All recipe behaviour, privacy and secret-handling constraints still apply.
