# Vercel Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Firebase Admin work on Vercel using a protected JSON environment variable while retaining local credential-file support.

**Architecture:** `adminServices()` selects explicit Firebase Admin credentials when `FIREBASE_SERVICE_ACCOUNT_JSON` is supplied; otherwise it uses Application Default Credentials as it does locally. Documentation lists the exact environment variables and safe deployment steps.

**Tech Stack:** Next.js 15, TypeScript, Firebase Admin SDK, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-11-vercel-deployment-design.md`

## Global Constraints

- `FIREBASE_SERVICE_ACCOUNT_JSON`, `GEMINI_API_KEY`, and `SESSION_SECRET` are server-only values.
- Keep `GOOGLE_APPLICATION_CREDENTIALS` working for local development.
- Do not add a secret value to source files, tests, Git, or documentation.

## Review Focus

- Valid service-account JSON selects explicit Firebase credentials.
- Missing Vercel JSON preserves Application Default Credentials.
- Malformed Vercel JSON fails clearly without including the secret value.
- Public Firebase values retain their existing `NEXT_PUBLIC_` names.
- The setup guide never instructs a user to commit a downloaded key file.

---

### Task 1: Add Vercel Firebase Admin credentials

**Files:**
- Modify: `src/lib/firebase/admin.ts`
- Create: `tests/unit/firebase-admin.test.ts`

**Interfaces:**
- Produces: `adminServices()` initializes Firebase Admin from `FIREBASE_SERVICE_ACCOUNT_JSON` when it is supplied.

- [ ] **Step 1: Write failing tests for JSON and local credential selection**

Test valid JSON invokes Firebase Admin `cert` with the parsed object, absent JSON invokes `applicationDefault`, and malformed JSON throws `Firebase server credentials are invalid.` without exposing the JSON text.

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `npm.cmd test -- --run tests/unit/firebase-admin.test.ts`

Expected: FAIL because the current module always calls `applicationDefault()`.

- [ ] **Step 3: Implement credential selection in `adminServices()`**

Parse `process.env.FIREBASE_SERVICE_ACCOUNT_JSON` only when present, pass `cert(parsedValue)` to `initializeApp`, and retain `applicationDefault()` otherwise.

- [ ] **Step 4: Run the focused test to verify it passes**

Run: `npm.cmd test -- --run tests/unit/firebase-admin.test.ts`

Expected: PASS.

### Task 2: Document the secure Vercel setup

**Files:**
- Modify: `.env.example`
- Modify: `README.md`

**Interfaces:**
- Produces: a user can identify the required Vercel environment-variable names and complete Firebase authorized-domain setup without exposing a secret.

- [ ] **Step 1: Add the variable name without a credential value**

List `FIREBASE_SERVICE_ACCOUNT_JSON` as an empty placeholder and state that it is Vercel-only.

- [ ] **Step 2: Add the numbered Vercel and Firebase setup guide**

Document GitHub import, Production and Preview variables, Firebase authorized domains, redeployment, and the prohibition on committing service-account JSON.

- [ ] **Step 3: Run the complete test suite**

Run: `npm.cmd test`

Expected: PASS.
