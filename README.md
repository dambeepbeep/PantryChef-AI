# PantryChef AI

PantryChef AI is a local Next.js application that helps users create recipes from the ingredients they already have.

## Requirements

- Node.js 24 LTS or newer
- A Gemini API key, stored only in a local `.env` file

## Setup

```powershell
Copy-Item .env.example .env
npm.cmd install
npx.cmd prisma migrate dev
npm.cmd run dev
```

Set `DATABASE_URL`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and a unique 32+-character `SESSION_SECRET` in `.env`. Never commit this file or expose these values to the browser.

## Commands

```powershell
npm.cmd test
npm.cmd run test:e2e
npm.cmd run build
npm.cmd run db:migrate
npm.cmd run db:studio
```
