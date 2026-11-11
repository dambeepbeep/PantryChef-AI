# PantryChef AI

PantryChef AI is a Next.js application that creates recipes from pantry ingredients. The active local configuration uses Firebase Authentication and Cloud Firestore in project `pantrychef-ai-e4428`; Gemini generation remains server-side.

## Requirements

- Node.js 22.23.4 (the portable runtime under `.tools/node-v22.23.4-win-x64` works with the installed native SQLite rollback dependency)
- A Gemini API key, stored only in a local `.env` file
- Firebase email/password authentication and Firestore Standard, plus a server service-account credential stored outside the repository

## Setup

```powershell
# Only for a fresh checkout: create .env from .env.example if it does not already exist.
npm.cmd install
npm.cmd run dev
```

Run commands from this implementation worktree, not the parent documentation-only checkout. Do not overwrite the existing `.env`. Configure the public Firebase web fields from `.env.example`, `NEXT_PUBLIC_APP_BACKEND=firebase`, and `GOOGLE_APPLICATION_CREDENTIALS` pointing at the downloaded JSON file outside the project. Never copy the JSON file into source or put its contents in a NEXT_PUBLIC variable. The web Firebase config is public; Admin credentials and Gemini keys are server-only.

Firebase Admin initializes lazily; the production build does not require cloud access. Firestore client rules remain deny-all; server services verify sessions and scope records under `users/{uid}`. The app does not enable Analytics, Storage, phone authentication or billing upgrades.

## Share a private test deployment with Vercel

1. Keep the GitHub repository private and never commit `.env`, a service-account JSON file, or a Gemini key.
2. In Firebase Console, open **Project settings** > **Service accounts** > **Generate new private key**. Download the JSON file and keep it private.
3. In Vercel, select **Add New** > **Project**, import this GitHub repository, and choose the Next.js framework preset.
4. Before the first deployment, open **Project Settings** > **Environment Variables**. Add the following values to both **Production** and **Preview**:

   - `NEXT_PUBLIC_APP_BACKEND=firebase`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_API_KEY`, and `NEXT_PUBLIC_FIREBASE_APP_ID` from the local `.env` file
   - `GEMINI_API_KEY` and `GEMINI_MODEL` from the local `.env` file
   - `SESSION_SECRET` from the local `.env` file
   - `FIREBASE_SERVICE_ACCOUNT_JSON`: paste the complete contents of the downloaded Firebase JSON file as one value

   The `FIREBASE_SERVICE_ACCOUNT_JSON`, `GEMINI_API_KEY`, and `SESSION_SECRET` values are secrets. Do not put any of them in a `NEXT_PUBLIC_` variable, GitHub, screenshots, or chat.
5. Deploy the project. Vercel displays a URL such as `pantrychef-ai.vercel.app`.
6. In Firebase Console, open **Authentication** > **Settings** > **Authorized domains**, add the Vercel domain without `https://`, and save.
7. Return to Vercel and redeploy after changing any environment variable. Test registration, login, and recipe generation from the Vercel URL before sharing it.

## Commands

```powershell
npm.cmd test
npm.cmd run test:e2e
npm.cmd run build
npm.cmd run db:migrate
npm.cmd run db:studio
```
## Recipe generation

The local configuration file is `.env` in this implementation worktree. Keep it out of Git. Set `GEMINI_API_KEY` and `GEMINI_MODEL` there, then restart the Next.js server. A random local `SESSION_SECRET` has been created for this checkout. Never paste keys into chat or client-side code.

Without a Gemini key/model, accounts and ingredient controls work and generation shows a configuration message. Automated generation tests inject a fake provider; the website itself always uses Gemini. Live provider output has not yet been verified with a real key.

The generator supports ingredients, diet, declared allergies, total time, servings, difficulty and English/Bahasa Melayu recipe text. Comma-separated ingredients become separate tags. Valid output is saved privately in Firestore; history browsing, pantry management and favourites remain planned work.

## Migration and rollback

The approved migration imports only `adam@gmail.com`, using a deterministic `legacy-{localId}` Firebase UID and its existing bcrypt password hash. Test accounts stay local. Import provenance, profile data and timestamps are verified; conflicting remote records are never overwritten. No plaintext password is needed.

```powershell
# Dry run by default; reads cloud state but makes no changes.
& '.tools/node-v22.23.4-win-x64/node.exe' --experimental-strip-types scripts/firebase-migration.mjs
# Apply only the explicit allowlist after a successful dry run.
& '.tools/node-v22.23.4-win-x64/node.exe' --experimental-strip-types scripts/firebase-migration.mjs --apply
```

The original `prisma/dev.db` remains intact. An SQLite backup and resumable migration progress live under ignored `.superpowers/firebase-migration/`. Do not delete these until the migration has been accepted.

For rollback, set `NEXT_PUBLIC_APP_BACKEND=sqlite` in the ignored `.env`, retain the original DATABASE_URL and SESSION_SECRET, then rebuild and restart. Backend selection is explicit; Firebase failures never silently switch storage to SQLite. Users must sign in again after switching. There is no dual-write or automatic reverse migration: data created only in Firebase after cutover does not appear in the old SQLite database.

Tests force the SQLite backend unless they explicitly test Firebase adapters; ordinary `npm.cmd test` does not contact the cloud. Live cloud smoke checks use a uniquely named temporary account and delete only that account's test documents.
