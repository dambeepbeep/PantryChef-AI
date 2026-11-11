# PantryChef AI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a secure, local Next.js application that turns a user's pantry ingredients and meal constraints into private, validated Gemini recipes.

**Architecture:** A Next.js App Router application serves public auth screens and authenticated dashboard pages. Route handlers authenticate a signed session, validate Zod input, own all SQLite/Prisma access, and call a server-only Gemini adapter that returns schema-validated recipe data. Recipe data is normalized into relational rows, while the client renders interactive forms and accessible animated results.

**Tech Stack:** Next.js App Router, TypeScript, React, Tailwind CSS, Framer Motion, Prisma 7 with SQLite, Zod, `@google/genai`, bcryptjs, Vitest, React Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-11-pantrychef-design.md`

## Global Constraints

- Use Node 24 LTS for predictable Prisma 7 compatibility; use `npm.cmd` and `npx.cmd` in this PowerShell environment.
- Pin `prisma` and `@prisma/client` to major version 7; SQLite is local and no database service is permitted.
- Keep `GEMINI_API_KEY` and `SESSION_SECRET` only in `.env`; expose neither through client code, route responses, logs, nor Git.
- Use Gemini structured JSON output and Zod validation; retry one malformed AI response once, then return a friendly retryable error without persisting data.
- All private route handlers authenticate first and scope database reads/writes by the authenticated user ID.
- Respect diet, declared allergies, maximum cooking time, servings, difficulty, and EN/BM output language in every generation prompt.
- Store every valid generated recipe as history; display only the newest 20 in the initial Recent recipes view; favourites are separate.
- Support motion-reduction preferences and phone widths without horizontal scroll.

## Review Focus

- A second user's recipe ID passed to favourite, remix, or detail endpoints must return `404` without revealing whether it exists; test in Task 7.
- An AI payload that parses as JSON but omits a required recipe field must be retried once and never be saved; test in Task 6.
- Ingredients differing only in casing or whitespace must not create duplicate tags or pantry rows; test in Tasks 5 and 7.
- A declared allergy embedded in a suggested substitution must not survive schema/prompt validation unchecked; test the prompt contract in Task 6 and manually verify TC-24 in Task 11.
- A 390 px viewport with reduced motion enabled must keep generator actions usable and avoid continuous animation; test in Task 10.

---

## File Structure

| Path | Responsibility |
| --- | --- |
| `package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts` | Tooling, scripts, and test runners. |
| `.env.example`, `.gitignore`, `README.md` | Safe local configuration and reproducible setup. |
| `prisma/schema.prisma`, `prisma/migrations/*` | SQLite schema and committed migration history. |
| `src/lib/{db,auth,session,validation,errors}.ts` | Server primitives shared by route handlers. |
| `src/lib/recipe/{schema,prompt,gemini,repository}.ts` | Recipe contracts, prompt construction, Gemini call/retry, and persistence. |
| `src/app/(public)/*`, `src/app/(private)/*` | Public and protected page routes. |
| `src/app/api/**/route.ts` | Authenticated JSON boundaries. |
| `src/components/{auth,generator,recipe,pantry,layout,ui}/*` | Focused interactive UI components. |
| `src/i18n/{dictionary,types}.ts` | EN/BM application text. |
| `tests/{unit,integration,e2e}/**` | Isolated unit, route integration, and critical browser-path tests. |

### Task 1: Bootstrap the Next.js workspace and test harness

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `tailwind.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `playwright.config.ts`
- Create: `.env.example`, `.gitignore`, `README.md`, `src/app/layout.tsx`, `src/app/globals.css`, `tests/setup.ts`
- Test: `tests/unit/environment.test.ts`

**Interfaces:**
- Produces npm scripts: `dev`, `build`, `start`, `test`, `test:watch`, `test:e2e`, `db:migrate`, and `db:studio`.
- Produces `src/app/layout.tsx` as the application root and a Vitest environment with Testing Library matchers.

- [ ] **Step 1: Write failing environment/configuration tests**

```ts
it("requires server-only Gemini and session environment variables", () => {
  expect(validateServerEnv({})).toMatchObject({ success: false });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm.cmd test -- environment.test.ts`

Expected: FAIL because `validateServerEnv` and test configuration do not exist.

- [ ] **Step 3: Scaffold the TypeScript Next.js App Router project and tooling**

Add the pinned dependencies: Next/React, Tailwind, Framer Motion, Prisma 7, Zod, `@google/genai`, bcryptjs, Vitest/Testing Library, and Playwright. Add `.env.example` placeholders for `DATABASE_URL`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and a 32+-character `SESSION_SECRET`; exclude `.env` and `*.db` from Git.

- [ ] **Step 4: Implement `validateServerEnv(env: NodeJS.ProcessEnv): SafeParseReturnType` in `src/lib/env.ts`**

Validate required server variables with Zod; do not import this module into client components.

- [ ] **Step 5: Run baseline verification**

Run: `npm.cmd test -- environment.test.ts` and `npm.cmd run build`

Expected: PASS; production build completes without exposing environment values.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json next.config.ts tsconfig.json tailwind.config.ts postcss.config.mjs vitest.config.ts playwright.config.ts .env.example .gitignore README.md src tests
git commit -m "chore: bootstrap PantryChef application"
```

### Task 2: Model the SQLite data and database client

**Files:**
- Create: `prisma/schema.prisma`, `prisma/migrations/<timestamp>_init/migration.sql`, `src/lib/db.ts`
- Test: `tests/integration/database-schema.test.ts`

**Interfaces:**
- Consumes: `DATABASE_URL` from Task 1.
- Produces: singleton `prisma` client from `src/lib/db.ts` and Prisma models `User`, `PantryItem`, `Recipe`, `RecipeIngredient`, `RecipeStep`, and `Favourite`.

- [ ] **Step 1: Write failing schema tests**

```ts
it("rejects a duplicate pantry name for the same user", async () => {
  await createPantryItem(user.id, "Onion");
  await expect(createPantryItem(user.id, " onion ")).rejects.toThrow();
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm.cmd test -- database-schema.test.ts`

Expected: FAIL because Prisma schema and helpers do not exist.

- [ ] **Step 3: Define the six-table Prisma schema and create its first migration**

Use cascades for user/recipe dependents, unique user email, normalized pantry-name uniqueness per user, ordered step uniqueness per recipe, and the composite favourite key. Include recipe mode, remix type, requested cuisine, language, constraints, and parent recipe relationship.

- [ ] **Step 4: Implement `prisma` singleton in `src/lib/db.ts`**

Use one development-safe Prisma client instance to prevent connection duplication during hot reload.

- [ ] **Step 5: Apply and verify migration**

Run: `npx.cmd prisma migrate dev --name init` and `npm.cmd test -- database-schema.test.ts`

Expected: migration succeeds; uniqueness and cascade tests pass.

- [ ] **Step 6: Commit**

```bash
git add prisma src/lib/db.ts tests/integration/database-schema.test.ts
git commit -m "feat: add PantryChef SQLite schema"
```

### Task 3: Implement account authentication and protected routing

**Files:**
- Create: `src/lib/auth.ts`, `src/lib/session.ts`, `src/lib/validation/auth.ts`
- Create: `src/app/api/auth/{register,login,logout}/route.ts`, `src/app/(public)/{page.tsx,login/page.tsx,register/page.tsx}`
- Create: `src/app/(private)/layout.tsx`, `src/middleware.ts`
- Create: `src/components/auth/{login-form,register-form}.tsx`
- Test: `tests/unit/{auth,session}.test.ts`, `tests/integration/auth-routes.test.ts`

**Interfaces:**
- Consumes: `prisma`, `SESSION_SECRET` and `User` from Tasks 1–2.
- Produces: `registerUser(input)`, `verifyCredentials(email, password)`, `createSession(userId)`, `getSessionUser()`, and `requireUser()`.

- [ ] **Step 1: Write failing auth/session tests**

```ts
it("stores a bcrypt hash and returns no password value", async () => {
  const user = await registerUser({ displayName: "Aisyah", email: "AISYAH@test.com", password: "Pantry123" });
  expect(user).toMatchObject({ email: "aisyah@test.com" });
  expect(user).not.toHaveProperty("passwordHash");
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm.cmd test -- auth.test.ts session.test.ts auth-routes.test.ts`

Expected: FAIL because auth/session modules and routes do not exist.

- [ ] **Step 3: Implement authentication primitives and route handlers**

Validate display name, email, and password length; lowercase email; hash with bcryptjs; return generic invalid-credential errors; use signed httpOnly sameSite cookies; clear the cookie on logout. Redirect unauthenticated private page visits to `/login` and return 401 JSON from protected APIs.

- [ ] **Step 4: Implement accessible login and registration forms**

Render server-safe errors, submit to API routes, and redirect a successful account/login to `/generate`.

- [ ] **Step 5: Run auth verification**

Run: `npm.cmd test -- auth.test.ts session.test.ts auth-routes.test.ts`

Expected: PASS for valid registration, duplicate email, short password, invalid login, logout, and private-route denial.

- [ ] **Step 6: Commit**

```bash
git add src tests
git commit -m "feat: add authenticated PantryChef accounts"
```

### Task 4: Define validated recipe contracts and the Gemini adapter

**Files:**
- Create: `src/lib/validation/{common,recipe}.ts`, `src/lib/recipe/{schema,prompt,gemini}.ts`
- Test: `tests/unit/recipe/{schema,prompt,gemini}.test.ts`

**Interfaces:**
- Consumes: server environment from Task 1 and authenticated request inputs from Task 3.
- Produces: `GenerateRecipeInput`, `RecipeOutput`, `parseRecipeOutput(value)`, `buildRecipePrompt(input, sourceRecipe?)`, and `generateRecipe(input, sourceRecipe?): Promise<RecipeOutput>`.

- [ ] **Step 1: Write failing recipe contract tests**

```ts
it("retries once when Gemini returns schema-invalid output", async () => {
  const client = mockGemini(["{ bad json", validRecipeJson]);
  await expect(generateRecipe(input, undefined, client)).resolves.toEqual(validRecipe);
  expect(client.calls).toBe(2);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm.cmd test -- tests/unit/recipe`

Expected: FAIL because recipe schemas and adapter do not exist.

- [ ] **Step 3: Implement the Zod contracts and prompt builder**

Bound input lengths and arrays, normalize tags, restrict diet/time/servings/difficulty/language/mode/remix enums, and define a strict output including title, story, times, nutrition estimate, ingredients, ordered steps, and chef tips. Prompt rules must exclude declared allergens, distinguish basic staples, and honour all constraints and selected language.

- [ ] **Step 4: Implement `generateRecipe` using `@google/genai` structured JSON output**

Use `GEMINI_MODEL`, request JSON Schema output, parse with Zod, retry exactly once only for unusable output, and map network/quota/provider failures to non-secret friendly error codes.

- [ ] **Step 5: Run recipe verification**

Run: `npm.cmd test -- tests/unit/recipe`

Expected: PASS for valid output, missing output fields, invalid JSON retry, retry exhaustion, allergy/diet prompt constraints, and input limits.

- [ ] **Step 6: Commit**

```bash
git add src/lib tests/unit/recipe
git commit -m "feat: add validated Gemini recipe generation"
```

### Task 5: Deliver the generator vertical slice

**Files:**
- Create: `src/lib/recipe/repository.ts`, `src/app/api/recipes/generate/route.ts`, `src/app/(private)/generate/page.tsx`
- Create: `src/components/generator/{generator-form,ingredient-tags,preference-fields,generation-status}.tsx`
- Create: `src/components/recipe/{recipe-card,recipe-detail}.tsx`
- Test: `tests/integration/recipe-generation-route.test.ts`, `tests/unit/components/{ingredient-tags,generator-form}.test.tsx`

**Interfaces:**
- Consumes: `requireUser`, `GenerateRecipeInput`, and `generateRecipe` from Tasks 3–4.
- Produces: `saveRecipe(userId, input, output): Promise<RecipeDetail>` and `POST /api/recipes/generate` returning `RecipeDetail`.

- [ ] **Step 1: Write failing route and component tests**

```ts
it("rejects generation with no ingredients", async () => {
  const response = await postAs(user, "/api/recipes/generate", { ingredients: [] });
  expect(response.status).toBe(400);
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npm.cmd test -- recipe-generation-route.test.ts ingredient-tags.test.tsx generator-form.test.tsx`

Expected: FAIL because the generation route, persistence, and components do not exist.

- [ ] **Step 3: Implement recipe persistence and generation API**

Persist the recipe, ingredients, and numbered steps in one transaction only after output validation. Set `mode` to standard or surprise; return the stored detail and never return Gemini credentials.

- [ ] **Step 4: Implement the generator and detail interface**

Use Enter-to-add, removable de-duplicated tags, option controls, an animated loading state, in-context retryable errors, full recipe output, calorie/allergy notices, and reduced-motion-safe transitions.

- [ ] **Step 5: Run vertical-slice verification**

Run: `npm.cmd test -- recipe-generation-route.test.ts ingredient-tags.test.tsx generator-form.test.tsx`

Expected: PASS for required tags, normalization, persistence, safe error mapping, and no invalid saves.

- [ ] **Step 6: Commit**

```bash
git add src tests
git commit -m "feat: generate and persist private recipes"
```

### Task 6: Add recent history, recipe detail ownership, and favourites

**Files:**
- Create: `src/app/api/recipes/{route.ts,[recipeId]/route.ts,[recipeId]/favourite/route.ts}`, `src/app/(private)/{recent/page.tsx,favourites/page.tsx,recipes/[recipeId]/page.tsx}`
- Create: `src/components/recipe/{recent-recipes,favourite-toggle,recipe-list}.tsx`
- Modify: `src/lib/recipe/repository.ts`, `src/app/(private)/generate/page.tsx`
- Test: `tests/integration/{recipe-access,favourites}.test.ts`

**Interfaces:**
- Consumes: `requireUser`, `RecipeDetail`, and repository from Tasks 3–5.
- Produces: `listRecentRecipes(userId, limit = 20)`, `findOwnedRecipe(userId, recipeId)`, `toggleFavourite(userId, recipeId)`, and corresponding protected routes.

- [ ] **Step 1: Write failing ownership and favourite tests**

```ts
it("does not disclose another user's recipe through favourite toggle", async () => {
  const response = await postAs(userB, `/api/recipes/${userARecipe.id}/favourite`, {});
  expect(response.status).toBe(404);
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npm.cmd test -- recipe-access.test.ts favourites.test.ts`

Expected: FAIL because history, ownership guards, and favourite routes do not exist.

- [ ] **Step 3: Implement owned recipe/history/favourite repository methods and APIs**

Order history newest-first with a hard 20-record initial limit. Scope every detail, list, and toggle query by `userId`; toggling a favourite must not delete the recipe.

- [ ] **Step 4: Implement Recent recipes, detail, and Favourites UI**

Show compact recent entries, full recipe pages, and a dedicated favourites list; preserve a consistent favourite state after toggling.

- [ ] **Step 5: Run ownership verification**

Run: `npm.cmd test -- recipe-access.test.ts favourites.test.ts`

Expected: PASS for own-only history/detail/favourites, 404 cross-user access, and favourite add/remove.

- [ ] **Step 6: Commit**

```bash
git add src tests
git commit -m "feat: add recipe history and favourites"
```

### Task 7: Add persistent pantry and generator loading

**Files:**
- Create: `src/lib/pantry.ts`, `src/app/api/pantry/route.ts`, `src/app/(private)/pantry/page.tsx`, `src/components/pantry/pantry-manager.tsx`
- Modify: `src/components/generator/generator-form.tsx`
- Test: `tests/unit/pantry.test.ts`, `tests/integration/pantry-route.test.ts`, `tests/unit/components/pantry-manager.test.tsx`

**Interfaces:**
- Consumes: `requireUser`, Prisma, and normalized ingredient helpers.
- Produces: `listPantry(userId)`, `addPantryItem(userId, rawName)`, `removePantryItem(userId, itemId)`, and protected pantry API methods.

- [ ] **Step 1: Write failing pantry tests**

```ts
it("merges pantry items into tags without duplication", () => {
  expect(mergeIngredientTags(["egg"], [" Egg ", "rice"])).toEqual(["egg", "rice"]);
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npm.cmd test -- pantry.test.ts pantry-route.test.ts pantry-manager.test.tsx`

Expected: FAIL because pantry module/routes/components do not exist.

- [ ] **Step 3: Implement pantry CRUD and ownership-scoped APIs**

Normalize values before unique storage, report duplicate item attempts as a friendly non-error note, and return 404 for another user's item ID.

- [ ] **Step 4: Implement pantry manager and “Use my pantry” merge action**

Allow add/remove/list; merge rather than overwrite generator tags and do not add duplicates.

- [ ] **Step 5: Run pantry verification**

Run: `npm.cmd test -- pantry.test.ts pantry-route.test.ts pantry-manager.test.tsx`

Expected: PASS for persistence semantics, duplicate handling, cross-user protection, and tag merge.

- [ ] **Step 6: Commit**

```bash
git add src tests
git commit -m "feat: add personal pantry management"
```

### Task 8: Add surprise and controlled remix flows

**Files:**
- Create: `src/app/api/recipes/[recipeId]/remix/route.ts`, `src/components/recipe/{surprise-button,remix-dialog}.tsx`
- Modify: `src/lib/validation/recipe.ts`, `src/lib/recipe/{prompt,repository}.ts`, `src/components/recipe/recipe-detail.tsx`
- Test: `tests/unit/recipe/remix.test.ts`, `tests/integration/remix-route.test.ts`

**Interfaces:**
- Consumes: generation and owned-recipe functions from Tasks 4–6.
- Produces: `RemixInput`, `createRemix(userId, recipeId, input): Promise<RecipeDetail>`.

- [ ] **Step 1: Write failing creative-mode tests**

```ts
it("persists a cuisine remix with an allowed target cuisine", async () => {
  const remix = await createRemix(user.id, original.id, { type: "cuisine", cuisine: "Japanese" });
  expect(remix.parentRecipeId).toBe(original.id);
  expect(remix.requestedCuisine).toBe("Japanese");
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npm.cmd test -- remix.test.ts remix-route.test.ts`

Expected: FAIL because creative routes and contracts do not exist.

- [ ] **Step 3: Implement surprise and remix constraints**

Support standard surprise generation and recipe-derived remixes. Accept only cuisine, spicier, healthier, or cheaper; cuisine choices are Asian, Malay, Italian, Mexican, Indian, Japanese, Korean, Mediterranean, or `surprise`. Reject cross-user original IDs.

- [ ] **Step 4: Implement Surprise and Remix controls**

Show a fixed cuisine selector only for cuisine remixes, preserve every inherited constraint, show the derived recipe, and make its parent relationship visible in detail.

- [ ] **Step 5: Run creative-mode verification**

Run: `npm.cmd test -- remix.test.ts remix-route.test.ts`

Expected: PASS for allowed options, invalid-option rejection, ownership, parent link, and surprise mode.

- [ ] **Step 6: Commit**

```bash
git add src tests
git commit -m "feat: add surprise and recipe remix modes"
```

### Task 9: Implement English/Bahasa Melayu preference

**Files:**
- Create: `src/i18n/{types,dictionary}.ts`, `src/app/api/account/language/route.ts`, `src/components/layout/language-toggle.tsx`
- Modify: `src/app/(private)/layout.tsx`, `src/lib/auth.ts`, visible application components
- Test: `tests/unit/i18n.test.ts`, `tests/integration/language-route.test.ts`

**Interfaces:**
- Consumes: authenticated user language field and `GenerateRecipeInput.language`.
- Produces: `Locale = "en" | "ms"`, `getDictionary(locale)`, and `updateLanguage(userId, locale)`.

- [ ] **Step 1: Write failing locale tests**

```ts
it("persists Bahasa Melayu as the account locale", async () => {
  await updateLanguage(user.id, "ms");
  expect((await findUser(user.id)).language).toBe("ms");
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npm.cmd test -- i18n.test.ts language-route.test.ts`

Expected: FAIL because locale dictionary and route do not exist.

- [ ] **Step 3: Implement dictionary, account locale update, and request propagation**

Use only `en` and `ms`, render application copy through the dictionary, persist the setting, and initialize recipe generation language from the current user preference.

- [ ] **Step 4: Implement the accessible language toggle**

Toggle EN/BM from private navigation; update the account and immediately rerender visible labels.

- [ ] **Step 5: Run locale verification**

Run: `npm.cmd test -- i18n.test.ts language-route.test.ts`

Expected: PASS for translated dictionary access, invalid locale rejection, persistence, and generation-language propagation.

- [ ] **Step 6: Commit**

```bash
git add src tests
git commit -m "feat: add English and Bahasa Melayu support"
```

### Task 10: Polish responsive, accessible experience and run automated end-to-end tests

**Files:**
- Modify: `src/app/globals.css`, `src/components/**/*.tsx`, `README.md`
- Create: `tests/e2e/{auth-and-generate,pantry-and-favourites,responsive}.spec.ts`
- Test: `tests/e2e/*.spec.ts`

**Interfaces:**
- Consumes: complete routes and UI from Tasks 1–9.
- Produces: a phone-safe, keyboard-operable interface and browser-level regression tests.

- [ ] **Step 1: Write failing end-to-end tests**

```ts
test("generator stays usable at phone width with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("button", { name: /generate/i })).toBeVisible();
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npm.cmd run test:e2e -- responsive.spec.ts`

Expected: FAIL until all required paths and viewport behavior exist.

- [ ] **Step 3: Apply accessibility and responsive polish**

Use semantic form labels, focus-visible states, keyboard operable tags/dialogs, error announcements, responsive grid/stack layouts, `prefers-reduced-motion` animation disabling, and no horizontal overflow at 390 px.

- [ ] **Step 4: Implement browser journeys using a mocked Gemini adapter in test mode**

Cover register/login, generate/save/view recipe, pantry load, favourite toggle, language persistence, and protected-page denial without real API traffic.

- [ ] **Step 5: Run browser and production checks**

Run: `npm.cmd run test:e2e` and `npm.cmd run build`

Expected: PASS; all critical journeys pass and production build has no errors.

- [ ] **Step 6: Commit**

```bash
git add src tests README.md
git commit -m "feat: polish accessible responsive recipe experience"
```

### Task 11: Validate fresh setup and execute the acceptance workbook

**Files:**
- Modify: `README.md`, `Documentss/PantryChef_Test_Cases.xlsx`
- Create: `docs/verification/2026-11-11-acceptance-results.md`
- Test: clean local setup and manual test cases TC-01 through TC-48.

**Interfaces:**
- Consumes: completed app and `.env.example`.
- Produces: reproducible setup instructions and completed acceptance evidence.

- [ ] **Step 1: Audit README commands and configuration documentation**

Document Node 24 LTS, PowerShell `npm.cmd`/`npx.cmd` usage, `.env` variables, Prisma migration, development server, test commands, model configuration, and no-secret rule.

- [ ] **Step 2: Perform a clean-install verification**

Run in a clean copy: `npm.cmd install`, `npx.cmd prisma migrate deploy`, `npm.cmd run build`, and `npm.cmd start`.

Expected: app starts without an external database service or undocumented configuration.

- [ ] **Step 3: Execute TC-01 through TC-48 and record actual results**

Record each test's result, status, tester/date in the existing workbook; document test environment, Gemini model/key availability, and any unresolved provider limitations in the verification note.

- [ ] **Step 4: Re-run complete automated checks**

Run: `npm.cmd test`, `npm.cmd run test:e2e`, and `npm.cmd run build`

Expected: all checks PASS before handoff; investigate any failure rather than marking a test passed.

- [ ] **Step 5: Commit verification artifacts**

```bash
git add README.md Documentss/PantryChef_Test_Cases.xlsx docs/verification
git commit -m "docs: record PantryChef acceptance verification"
```

## Self-Review

1. **Spec coverage:** Tasks 1–3 cover setup and secure authentication; Tasks 4–5 cover structured AI generation; Tasks 6–7 cover retention, favourites, and pantry; Tasks 8–9 cover creative and bilingual requirements; Tasks 10–11 cover usability, security regression, and the entire test workbook. No uncovered design requirement remains.
2. **Step scan:** Every task begins with a failing test, specifies an exact interface or constrained implementation action, runs a named verification command, and commits a coherent change.
3. **Type consistency:** `GenerateRecipeInput` and `RecipeOutput` originate in Task 4 and are consumed by Tasks 5, 8, and 9. `RecipeDetail` originates in Task 5 and is used by Tasks 6 and 8. All ownership-sensitive functions accept `userId` first.
4. **Review focus:** Each of the five high-risk cases is assigned to Tasks 5, 6, 7, 4/11, and 10 respectively.
5. **Proportion:** This plan specifies interfaces, test cases, constrained values, and verification without transcribing component implementations.
