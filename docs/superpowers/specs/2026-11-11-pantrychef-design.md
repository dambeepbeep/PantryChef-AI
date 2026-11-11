# PantryChef AI — Product and Technical Design

**Date:** 2026-11-11  
**Status:** proposed; awaiting approval

## Intent

PantryChef AI is a local-first hackathon web application for students and busy
cooks who want to decide what to cook using ingredients they already own. A
registered user provides ingredient tags and meal constraints, receives a
structured recipe from Google Gemini, and can return to it later. The product
reduces food waste and decision time while demonstrating practical, safe use
of generative AI.

## Success criteria

- A new user can register, generate a fitting recipe from at least one
  ingredient, and retrieve it again without losing it.
- All user-owned content is private and server-side routes enforce ownership.
- Gemini output is validated before display or persistence, with a friendly
  retry path for provider, network, quota, and malformed-output failures.
- The local app installs and runs without a separate database server.
- The supplied 48 acceptance tests pass, including phone-width and
  reduced-motion checks.

## Goals

- Email/password authentication with signed, httpOnly session cookies.
- Persistent personal pantry, recipe history, and favourites.
- Recipe generation constrained by ingredients, diet, allergies, cooking time,
  servings, difficulty, and English/Bahasa Melayu language.
- Surprise and remix modes that preserve the relationship to the original
  recipe.
- An attractive, responsive, accessible hackathon demo.

## Non-goals

- Ingredient recognition from photos, recipe photos, shopping lists,
  administration, social login, sharing, ratings, comments, or native apps.
- Medical or nutritional advice. Calories remain estimates and recipes display
  an allergy reminder.
- Production-scale deployment, multi-user collaboration, and advanced recipe
  search/filtering.

## Anti-goals

- Never expose the Gemini key or password hashes to the browser.
- Never display or save output that fails the recipe schema.
- Never mix one user's pantry, history, recipes, or favourites with another's.
- Do not add a database server or require nonstandard local tooling.

## Chosen delivery approach: vertical slices

### Approaches considered

1. **Must-have prototype first.** Build only the required features, then add
   enhancements if time remains. This is low risk but can leave related flows
   fragmented.
2. **Full scope in one pass.** Build every required and optional feature
   together. It maximizes feature coverage but creates substantial integration
   risk for a hackathon.
3. **Vertical slices — chosen.** Complete one usable end-to-end path before
   adding the next: security foundation, core recipe generation, pantry and
   favourites, presentation features, and verification. This gives the team a
   demonstrable app early while keeping all documented features in scope.

The user selected option 3.

## Product behaviour

### Accounts and access

Visitors see landing, registration, and login pages only. Registration accepts
a display name, normalized unique email, and password of at least eight
characters. Passwords are bcrypt hashes. Login errors stay generic. A signed,
httpOnly cookie identifies the authenticated user for the session. Private
pages and API routes redirect or reject unauthenticated requests.

### Recipe generation

The generator accepts de-duplicated ingredient tags plus diet, comma-separated
allergies, maximum cooking time, servings, difficulty, and selected language.
At least one ingredient is required. The server validates every request, then
calls Gemini with a strict JSON-schema response format. It allows basic staples
only, marks them separately, honours constraints, and asks for the selected
language.

The server validates the returned data with Zod. If it is invalid, it retries
once; after that or on provider/network/quota failure, it returns a friendly
retryable error. It persists only valid recipes and responds with the saved
recipe. The interface shows a reduced-motion-safe loading state and labels
calories as estimates with an allergy notice.

### Recipe retention

Every successful recipe is retained privately as **Recent recipes**, so users
do not lose an expensive or time-consuming generation. The initial view is a
compact latest-first list limited to 20 entries; no search or filtering is in
scope. Favourites are a separate, user-curated list. A recipe may be in history
without being a favourite.

### Pantry and saved recipes

Users add, remove, and persist uniquely normalized pantry item names. “Use my
pantry” merges pantry items into current ingredient tags without duplication.
Users can toggle a favourite, view only their favourites, open the full
recipe, and remove it from favourites without deleting its history.

### Creative and language features

Surprise mode asks for an unusual fusion recipe using the same constraints.
Remix starts from a stored recipe and supports cuisine, spicier, healthier, and
cheaper transformations; the new recipe records its original recipe ID and
remix type. Cuisine remix presents fixed choices—Asian, Malay, Italian,
Mexican, Indian, Japanese, Korean, and Mediterranean—plus “Surprise cuisine”
for Gemini to choose creatively. The EN/BM toggle translates application labels
using a local dictionary and stores the selected account language. Generation
prompts produce recipe content in that language.

## Technical design

- **Framework:** Next.js App Router with TypeScript, React, Tailwind CSS, and
  Framer Motion. Server Components handle protected page data; client
  components own interactive tags, forms, and animations.
- **HTTP boundary:** Next.js route handlers grouped by auth, pantry, recipes,
  favourites, and account language. Route handlers authenticate first,
  validate Zod input, enforce resource ownership in queries, and return typed
  JSON.
- **Database:** SQLite with Prisma 7 and an explicit Prisma schema/migrations.
  The existing six-table design is retained: users, pantry_items, recipes,
  recipe_ingredients, recipe_steps, and favourites. Prisma 7 is pinned because
  the documented SQLite migration commands use its stable workflow.
- **AI provider:** `@google/genai` server-side client with the Gemini model
  selected via `GEMINI_MODEL`. Use Gemini structured output with a JSON schema,
  then validate the result again with Zod. The default model name is deployment
  configuration, not hardcoded product logic.
- **Sessions:** a signed encrypted/token cookie carrying the user identifier;
  the session secret is in environment configuration. Cookie flags are secure
  in production and httpOnly/sameSite in all environments.
- **Input and output:** Normalize ingredient/pantry values (trim, lowercase for
  uniqueness while retaining readable display form), set bounded string and
  array limits, and use enums for all selectable options.
- **UI:** A generator dashboard is the main authenticated view. Navigation
  reaches pantry, recent recipes, and favourites. Use semantic labels, keyboard
  operation, responsive layouts, and `prefers-reduced-motion` fallbacks.

## Data rules

- `users.email` is lowercased and unique. `users.language` is `en` or `ms`.
- Pantry uniqueness is per `(user_id, normalized_name)`.
- Recipes always have an owning user and a generation mode (`standard`,
  `surprise`, `remix`). A remix references an original recipe owned by the same
  user.
- Recipe ingredients and steps cascade from their recipe. Steps are numbered
  uniquely per recipe.
- Favourites use `(user_id, recipe_id)` as a composite key. Favourite reads
  only select recipes owned by that same user.
- A cuisine remix stores the requested preset (or `surprise`) so the recipe's
  provenance is understandable in history.

## Delivery sequence

1. **Foundation:** create the Next.js project, dependency lockfile, environment
   template, Prisma schema/migration, database client, auth helpers, and
   protected route pattern.
2. **Core recipe slice:** generator UI, input validation, Gemini adapter,
   structured recipe schema/retry, persistence, result detail, and error/loading
   states.
3. **Retention slice:** recent-history page/section, pantry CRUD and load,
   favourite toggle/list/detail.
4. **Experience slice:** surprise/remix flow, EN/BM dictionary and persisted
   language preference, responsive and reduced-motion polish.
5. **Verification slice:** automated unit/integration coverage for critical
   validation/ownership/schema paths; execute all 48 manual acceptance cases;
   test clean installation, build, and production start.

## Machine and configuration requirements

- Windows with Git and an LTS Node.js runtime. Node 24 LTS is recommended for
  predictable Prisma 7 compatibility; the current machine has Node 26.13 and
  can be evaluated before changing it.
- npm is already installed, but this machine's PowerShell execution policy
  blocks `npm.ps1` and `npx.ps1`; use `npm.cmd` and `npx.cmd` in PowerShell
  unless the user changes that policy.
- Internet access and a Google AI Studio Gemini key restricted to the Gemini
  API. Configure it only in `.env`; commit `.env.example` with placeholders.
- No SQLite service, Docker, Python, or separate backend installation.
- Prisma may require the Microsoft Visual C++ 2015+ Redistributable on Windows;
  install it only if the Prisma engine reports it missing.

## Open builder decisions

- Exact page-level visual direction, copy, icon set, and colour palette.
- Exact cookie signing implementation/library, provided it satisfies the stated
  security constraints.
- Exact test framework and test distribution, provided critical auth,
  validation, ownership, and AI parser behaviours are covered.
- The final stable Gemini model configured in `.env` after the API key is
  provisioned and a latency/cost check is performed.

## Acceptance and verification

The supplied test workbook is the final manual acceptance checklist. In
addition, a clean local setup must succeed using `npm.cmd install`, Prisma
migration, `npm.cmd run dev`, and `npm.cmd run build`; secrets must remain out
of version control and browser payloads.
