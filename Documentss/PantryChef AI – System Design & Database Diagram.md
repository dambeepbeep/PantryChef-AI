# PantryChef AI – System Design & Database Diagram

Nov 6, 2026

## 1. Technology Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Frontend | Next.js (React), Tailwind CSS, Framer Motion | Pages, tag input for ingredients, animated loading and recipe cards |
| Backend | Next.js Route Handlers (API routes) | Auth, pantry and recipe endpoints in the same project as the frontend |
| Authentication | Email and password, bcrypt hashing, signed httpOnly session cookie | Register, login, logout, and protecting private routes |
| Database | SQLite through the Prisma ORM | Stores users, pantry items, recipes and favourites in one local file |
| AI | Google Gemini API (server-side only) | Generates, remixes and translates recipes as structured JSON |
| Validation | Zod | Checks user input and the AI's JSON before it is shown or saved |
| Language | Simple EN / BM text dictionary | Interface text; recipe language is set in the Gemini prompt |

## 2. System Architecture

&#91;embedded content: architecture · browser, server, SQLite, Gemini\]

The browser sends JSON to the server's API routes. Every route group reads and writes SQLite, and only the recipe routes call Gemini.

**Generate-recipe flow**

1. The user adds ingredients and options, then clicks Generate.
2. The browser sends them to the recipe route, which checks the session cookie.
3. The server validates the input, builds the prompt and calls Gemini.
4. Gemini returns recipe JSON; the server validates it (one retry if it is invalid).
5. The server saves the recipe, its ingredients and its steps to SQLite.
6. The server returns the recipe and the browser animates the result card in. Saving a favourite is a separate request that adds one row to favourites.

## 3. Database Diagram (ERD)

&#91;embedded content: ERD · 6 tables\]

A user owns pantry items and recipes. A recipe owns its ingredients and steps, and a remix points back to its original recipe through parent\_recipe\_id. Favourites is the join table between users and recipes. Section 4 lists every column and its type.

## 4. Table Dictionary

| Table | Columns | Rules |
| --- | --- | --- |
| users | id (INT, PK), email (TEXT, unique), password\_hash (TEXT), display\_name (TEXT), language (TEXT: en or ms), created\_at (DATETIME) | Email is stored in lowercase. Deleting a user deletes all of their data. |
| pantry\_items | id (INT, PK), user\_id (INT, FK to users), name (TEXT), created\_at (DATETIME) | Unique on user\_id + name, so an item cannot be added twice. |
| recipes | id (INT, PK), user\_id (INT, FK to users), parent\_recipe\_id (INT, FK to recipes, nullable), mode (TEXT: standard, surprise or remix), remix\_type (TEXT, nullable: cuisine, spicier, healthier or cheaper), language (TEXT), title (TEXT), story (TEXT), diet (TEXT), allergies (TEXT), servings (INT), difficulty (TEXT), cook\_minutes (INT), calories\_per\_serving (INT), chef\_tips (TEXT), created\_at (DATETIME) | Every generated recipe is stored. parent\_recipe\_id is filled only for remixes. |
| recipe\_ingredients | id (INT, PK), recipe\_id (INT, FK to recipes), name (TEXT), quantity (TEXT), substitution (TEXT, nullable), is\_from\_user (BOOLEAN) | is\_from\_user is false for basic staples the AI added, such as salt, oil or water. |
| recipe\_steps | id (INT, PK), recipe\_id (INT, FK to recipes), step\_number (INT), instruction (TEXT) | Unique on recipe\_id + step\_number. |
| favourites | user\_id (INT, PK and FK to users), recipe\_id (INT, PK and FK to recipes), saved\_at (DATETIME) | Composite key stops the same recipe being saved twice. Links users and recipes many-to-many. |

**Relationships**

- One user has many pantry items, recipes and favourites.
- One recipe has many ingredients and many steps.
- A recipe can have many remixes (self-reference through parent\_recipe\_id).
- Users and recipes are many-to-many through favourites.
- Deleting a user or a recipe also deletes the rows that depend on it (cascade).

## 5. AI Integration and Design Decisions

The recipe route builds a prompt from the user's ingredients, options and language, asks Gemini for JSON in a fixed shape, validates it with Zod, retries once if it is invalid, then saves it to the database and returns it to the browser.

**Expected JSON from Gemini**

```json
{
  "title": "Egg Fried Rice with Chilli Crisp",
  "story": "One or two sentences about the dish.",
  "cook_minutes": 25,
  "difficulty": "Easy",
  "servings": 2,
  "calories_per_serving": 450,
  "ingredients": [
    { "name": "egg", "quantity": "2", "substitution": "firm tofu", "is_from_user": true },
    { "name": "cooking oil", "quantity": "1 tbsp", "substitution": null, "is_from_user": false }
  ],
  "steps": ["Beat the eggs.", "Heat the oil."],
  "chef_tips": "A short tip."
}
```

**Prompt rules**

- Use the listed ingredients plus basic staples only (salt, oil, water, common spices), and mark staples with is\_from\_user = false.
- Follow the chosen diet, never include a declared allergen, and respect the time limit, servings and difficulty.
- Write the whole recipe in the selected language (English or Bahasa Melayu).
- Surprise mode asks for an unusual fusion idea. Remix mode sends the original recipe and the remix type (cuisine, spicier, healthier or cheaper).

**Design decisions**

- Gemini is called only from the server, so the API key never reaches the browser. The model name is read from an environment variable, so it can be changed without editing code.
- Recipes are stored as rows (recipes, ingredients, steps), not as one text blob, so they can be listed, filtered and remixed.
- SQLite keeps setup to a single file, so a marker can run the project without installing a database server.
- Every generated recipe is stored, and a favourite is a link row, so saving and unsaving never copies or deletes recipe data.
