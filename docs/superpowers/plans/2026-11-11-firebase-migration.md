# Firebase Migration Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline, task by task, with test-first verification.

**Goal:** Connect approved Firebase login and Firestore storage while preserving the real local account and rollback data.
**Architecture:** Firebase browser email/password Auth exchanges a recent ID token for an httpOnly server session. Next.js Admin services own profiles and user-scoped recipe writes. Explicit APP_BACKEND chooses sqlite or firebase; no silent fallback.
**Tech Stack:** Existing Next.js/TypeScript, Firebase JS and Admin SDKs, Vitest, Playwright.
**Spec:** docs/superpowers/specs/2026-11-11-firebase-migration-design.md (approved by user).

## Global Constraints

Project pantrychef-ai-e4428; preserve UI and ingredient splitting. No billing/deployment/Analytics changes. No secret material in Git/output/client. Preserve SQLite and only migrate adam@gmail.com with deterministic legacy IDs. Use portable Node 22.23.4. Automated tests must not access cloud by default.

## Review Focus

Token with wrong project or stale auth_time; CSRF token mismatch; service failure after registration; invalid recipe reaching storage; migration rerun/conflicting existing user. Exercise these in the owning tests below.

### Task 1: Firebase configuration and adapters

Files: src/lib/firebase/{admin,client,session-service}.ts, tests/unit/firebase-session.test.ts, package manifests, .env.example, ignored .env.
Interfaces: adminServices() -> {auth,db}; browserAuth(); createFirebaseSession(token, now) -> cookie; firebaseSessionUser(cookie) -> safe profile/null.
- [ ] Write rejection/provisioning tests, run RED.
- [ ] Install compatible SDKs; lazy server Admin initialization; in-memory browser Auth; credential path only in .env; configuration errors are safe.
- [ ] Implement recent-login/project checks, revoked-cookie verification and profile transaction; run GREEN.

### Task 2: Session routes and browser forms

Files: src/app/api/auth/{csrf,session}/route.ts, src/lib/session.ts, src/lib/auth-handler.ts, src/components/auth/auth-form.tsx, logout route, tests/integration/firebase-session-route.test.ts.
Interfaces: GET csrf -> double-submit token; POST session({idToken,csrfToken}) -> cookie; existing requireUser/getSessionUser dispatch to explicit backend.
- [ ] Test CSRF/origin rejection and anonymous access RED.
- [ ] Preserve SQLite path as explicit rollback; Firebase mode retires password API handlers. Use recent verified UID for profile provisioning; clear browser auth in finally. Allow current-browser logout; HTTPS Secure cookies, explicit localhost HTTP exception only.
- [ ] Run route/component tests GREEN and keep existing SQLite tests isolated from local .env.

### Task 3: Firestore recipe persistence

Files: src/lib/recipe/repository.ts, src/lib/recipe/schema.ts, tests/unit/firebase-repository.test.ts.
Interfaces: saveRecipe(userId:number|string,input,output) -> RecipeDetail with string|number id; Firebase branch uses users/{uid}/recipes/{autoId}; listRecentFirebaseRecipes(uid,limit=20) -> saved recipes.
- [ ] Test UID scoping, invalid output/no writes, ID type and newest-first limit RED.
- [ ] Single-document recipe writes with embedded arrays, preferences and timestamp; preserve SQLite branch. Deny-all browser Firestore rules checked, not loosened.
- [ ] Run GREEN plus full suite/build without network calls at build time.

### Task 4: Resumable migration

Files: scripts/firebase-migration.mjs, scripts/firebase-migration-core.mjs, tests/unit/firebase-migration.test.ts.
Interfaces: planMigration(source) -> deterministic records; migrate({apply,auth,db,source}) -> counts/progress; dry-run default.
- [ ] Test allowlist, dry-run/no writes, conflict refusal and repeat-safe record creation RED.
- [ ] Use SQLite backup API; read only allowlisted real user, bcrypt import without email verification; preserve timestamp/parent/ordered data. Match existing remote records or stop, never overwrite; per-record deterministic progress supports retry. Validate recipe source before writes.
- [ ] Verify tests then credential metadata and cloud reads; dry-run; apply allowlisted migration; verify imported ownership/counts. Keep APP_BACKEND=sqlite until verified.

### Task 5: Cutover and browser verification

Files: README.md, Firebase smoke script, checkpoint ledger.
- [ ] Select Firebase only after import verification; build and restart localhost:3100.
- [ ] Create a uniquely named temporary cloud test user; exercise register/login/logout, private redirect, tags, missing Gemini configuration and user-scoped write/read. Remove only that test user's data.
- [ ] Run full suite, build, secret-bundle check and responsive screenshots. Record live versus mock evidence, unresolved issues and rollback instructions. Final whole-change review before claiming completion.

## Self-review

Approved scope maps to five tasks. Identity crossing runtime boundaries permits number|string only for rollback compatibility; Firebase services require string UIDs. Default backend stays sqlite until live migration passes. No direct browser Firestore access is introduced. SDK version selection and exact minor helper names remain routine implementation choices.
