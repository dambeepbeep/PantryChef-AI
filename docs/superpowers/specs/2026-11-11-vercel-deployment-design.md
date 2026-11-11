# Vercel Deployment Design

## Intent

Deploy PantryChef as a private, personal Vercel-hosted test application so friends can register and generate recipes through one URL without receiving any credentials or source archive.

## Goals

- Keep Firebase Admin credentials server-only in Vercel.
- Preserve the existing local development path that uses `GOOGLE_APPLICATION_CREDENTIALS`.
- Use one explicit JSON environment variable for Vercel service-account credentials.
- Document the exact Vercel and Firebase setup steps without ever committing secrets.

## Non-goals

- Automating account creation, deployment, or cloud billing.
- Changing Firebase rules, data model, or Gemini behavior.
- Supporting multiple hosting vendors.

## Approach

Use `FIREBASE_SERVICE_ACCOUNT_JSON` on Vercel. When set, the server parses it and initializes Firebase Admin with `cert(...)`; otherwise it retains `applicationDefault()` for local file-based credentials. Invalid JSON fails with a clear server-only configuration error. The private JSON variable, Gemini key, and session secret are never prefixed `NEXT_PUBLIC_`.

## Constraints

- Vercel Hobby is for personal, non-commercial testing.
- No credentials may be written to source control, `.env.example`, or documentation examples.
- Firebase web configuration values remain `NEXT_PUBLIC_...`; Firebase Admin credentials remain server-only.

