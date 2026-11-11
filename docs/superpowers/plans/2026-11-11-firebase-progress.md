# Firebase migration execution ledger

Spec approved by user; plan: docs/superpowers/plans/2026-11-11-firebase-migration.md.
Worktree feat/pantrychef-ai; preserve all existing uncommitted work.

- Baseline: 18 tests passed before migration.
- Session service RED: missing module; GREEN: 4 tests validating verified UID/profile, stale/project mismatch rejection, revocation and transient provisioning recovery.
- Route/storage RED: missing modules; GREEN: 2 tests validating same-origin+CSRF and UID-scoped validated output.
- Importer RED: missing module. Tests cover allowlist/dry-run, remote conflicts and resuming partial creates.
- Credentials: only local ADC path in ignored .env; web config from user. Metadata confirmed correct project, private contents never emitted. Backend remains sqlite pending verified import.
- Ruling: Firebase 13 browser package transitive modules require Node >=24.12; use firebase 12.6 (app/auth >=20) and firebase-admin 14.5 (>=22). Pin shared app/app-compat peer packages to their Firebase 12.6 versions because Admin's optional Realtime Database dependency otherwise pulls Node24 peers. No Realtime Database feature used.
- Ruling: retain numeric|string IDs in shared output solely for explicit SQLite rollback; Firebase services reject non-string or path-containing owners.
- Ruling: same browser logout only; no global session revocation on logout, as permitted by spec.
- Fixed pre-existing test type issue: Testing Library getByRole options do not support exact; name matching already defaults to exact for a string.
- Npm audit reports vulnerabilities in the dependency tree. Do not run blanket audit fix or migrate framework as part of this task; record at handoff.

Cloud dry run succeeded (1 account, 0 recipes/pantry/favourites). Apply succeeded with verified Firestore profile, original SQLite retained and SQLite backup saved under ignored .superpowers/firebase-migration/. Only allowlisted adam@gmail.com imported with bcrypt hash. Local backend now Firebase; switch back requires explicit NEXT_PUBLIC_APP_BACKEND=sqlite plus rebuild/restart. No cloud rules deployment performed; console production deny-all rules remain the intended setting, with matching firestore.rules added locally.

## Final verification

- Full suite: 31 tests in 14 files passed after review fixes. Production build passed. Existing native SWC fallback warning remains. Typecheck and git diff whitespace check passed.
- Live Firebase browser smoke passed: registration, Firestore profile, sign-in, comma tags, missing Gemini config message, Firestore document write/read, sign-out, anonymous private-page redirect and anonymous API 401. Temporary test account and only its documents were removed.
- Real account import verified and rerun successfully with provenance marker; no duplicate/overwrite. Zero real-account recipes/pantry/favourites existed to import.
- Live Firestore rules read through Admin SDK: every allow statement is false. No rules were deployed or modified.
- Client static bundle scan: no private-key header, credential filename marker, or GOOGLE_APPLICATION_CREDENTIALS reference found. Credential stays outside repo; .env ignored.
- Taste source lint: 0 FAIL/0 WARN. Authenticated Firebase screenshots at 1440/768/390 opened; no overflow. Existing accepted uneven empty-result/form panel heights remain; same original style, no redraw.
- Final preview runs at localhost:3100 with Firebase selected. Live Gemini remains untested without its API key/model. Main app's history/pantry/favourites/remix features are outside this migration.

## Final review and fixes

Fresh reviewer found no Critical issues and four Important issues. All four fixed in one pass:
- Session outage returned framework errors: regression failed then passed with safe API 503; root app error boundary added above the private layout.
- Credential JSON parse could escape sanitized handling: fixture subprocess test reproduced leaked dummy sentinel, then passed after complete CLI top-level catch.
- Matching UID/email was insufficient for import resume: disabled/unproven-account regression failed then passed; imported Auth invariants and custom provenance claim verified, including after creation. The initially imported real account received its marker only after local progress/Auth/profile evidence matched.
- Recipe source metadata/parent ownership was not validated: nonempty preference and foreign-parent regression failed then passed; source preferences now parsed by generation schema and compared with scalar fields before writes.

Reviewer-declined matters: cloud import, credentials/project metadata, rules, browser behaviour, final build/bundle and Gemini were not independently executed by reviewer. Executor verified all except live Gemini, which remains dependent on its own credentials and outside this migration.

Final: minor (deferred): newest-first/limit behavior of the unused recent-history query lacks its own unit test; no history page is implemented yet. Cost: cover this helper before wiring history UI.
Final: Ruling: stale README/status documentation was necessary rollout guidance, so updated with active backend, credential setup, migration and rollback steps rather than leaving it deferred. Cost if wrong: documentation-only churn.

Dependency audit still reports 29 issues in the tree (3 moderate, 23 high, 3 critical); no blanket audit fix/framework upgrade was performed. Review dependency advisories before deployment. No deployment, billing upgrade, push or merge performed.
