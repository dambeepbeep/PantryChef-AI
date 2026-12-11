<div align="center">

# 👨‍🍳 PantryChef AI

### A Web App That Turns Your Pantry Into a Recipe, Powered by AI

**Type what you have, pick your diet and time, and get a usable recipe in seconds — with bilingual support and one-click favourites.**

![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer%20Motion-Animations-0055FF?logo=framer&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-SQLite-2D3748?logo=prisma&logoColor=white)
![Gemini](https://img.shields.io/badge/AI-Google%20Gemini-8E75B2?logo=googlegemini&logoColor=white)
![Zod](https://img.shields.io/badge/Validation-Zod-3E668B?logo=typescript&logoColor=white)
![Hackathon](https://img.shields.io/badge/SDT%202143-Mini%20AI%20Hackathon-blueviolet)

</div>

---

## 👥 Team Members

| Name | Role | GitHub |
|---|---|---|
| Wan Adam Haikal | Full-Stack / Documentation | [@dambeepbeep](https://github.com/dambeepbeep) |

*Course: SDT 2143, German-Malaysian Institute (GMI)*

---

## 📑 Table of Contents

- [Introduction](#-introduction)
- [Features](#-features)
- [Problem Faced & Who It Affects](#-problem-faced--who-it-affects)
- [Technical Architecture](#-technical-architecture)
- [Implementation Details](#-implementation-details)
- [Technology Stack](#-technology-stack)
- [Database Schema](#-database-schema)
- [AI Integration](#-ai-integration)
- [Challenges Faced](#-challenges-faced)
- [Future Roadmap](#-future-roadmap)
- [Quick Start](#-quick-start)
- [License](#-license)

---

## 📌 Introduction

**PantryChef AI** is a web application that turns the ingredients you already have into a complete, tailored recipe using the **Google Gemini API**. Built for the **SDT 2143 Mini AI Hackathon** (theme: AI for Productivity, with creative features).

Students and busy people lose time deciding what to cook, searching recipe sites that assume ingredients they do not have, and end up wasting food. PantryChef AI flips the workflow: you type what is already in your pantry, set simple limits (diet, allergies, cooking time, servings, difficulty), and get a usable recipe in seconds — with ingredient quantities, numbered steps, calorie estimates, substitutions, and chef tips.

Because it is a single-stack Next.js web app with a local SQLite database, it runs with `npm install` and no separate database server — deployable anywhere Node.js runs.

---

## 🚀 Live Demo

Try PantryChef AI live — no setup required:

**👉 https://pantry-chef-ai-nu.vercel.app/**

Register an account, add ingredients from your pantry, and generate a recipe with the Google Gemini API.

---

## ✨ Features

- **🔐 Register & login** — email and password authentication with bcrypt-hashed passwords and signed session cookies.
- **📦 Ingredient input** — type ingredients as tags, add and remove them, with at least one required to generate.
- **🍱 Pantry list** — save ingredients to a personal pantry that persists between sessions; load all pantry items into the generator with one click.
- **⚙️ Preferences** — choose diet (None, Halal, Vegetarian, Vegan), list allergies, set maximum cooking time (15/30/45/60 min), servings (1–8) and difficulty (Easy/Medium/Hard).
- **🤖 AI recipe generation** — get a recipe with title, short story, ingredient list with quantities, numbered steps, cooking time, difficulty, estimated calories per serving, substitutions and chef tips — powered by the Google Gemini API.
- **✨ Surprise me** — generate a creative fusion recipe from the same ingredients with one button.
- **🔁 Remix recipe** — re-generate a recipe as a different cuisine, spicier, healthier or cheaper version, linked to the original.
- **❤️ Save favourites** — mark generated recipes as favourites and view them in a saved-recipes list.
- **🌐 Bilingual interface** — switch the interface and generated recipes between English and Bahasa Melayu; the choice is remembered on the account.
- **⚠️ Error handling** — friendly messages with retry options if the AI fails, times out, or returns invalid output.
- **🎨 Animated feedback** — animated loading state while generating, smooth transitions for tags and recipe cards, respects reduced-motion preferences.

---

## 🔎 Problem Faced & Who It Affects

### The Problem

Deciding what to cook from what is already in the kitchen is a daily friction point:

- **Time-consuming decisions** — people scroll through recipe sites that assume ingredients they do not own.
- **Food waste** — ingredients sit unused because no recipe fits what is available.
- **Dietary restrictions** — halal, vegetarian, vegan and allergy needs make generic recipes hard to trust.
- **Language barriers** — recipe content is often only in one language, limiting accessibility for local users.

### Who It Affects

| Group | Impact | How PantryChef AI helps |
|---|---|---|
| **Students** | Tight budgets and limited cooking time | Recipes from ingredients they already have, fast |
| **Busy professionals** | Little time to plan meals | Generate a recipe in seconds from pantry staples |
| **Home cooks with dietary needs** | Must manually filter recipes for halal, vegetarian, allergies | Built-in diet and allergy filters with allergen exclusion |
| **Multilingual households** | Recipe content rarely available in Bahasa Melayu | Full bilingual interface and recipe output |

By flipping the recipe-discovery workflow — ingredients first, recipe second — PantryChef AI reduces decision fatigue and helps users cook with what they already own.

---

## 🏗️ Technical Architecture

PantryChef AI follows a **single-stack web architecture**: a Next.js application with API routes serving both the frontend UI and backend logic, backed by a local SQLite database and server-side Gemini API calls.

```mermaid
flowchart LR
    A["🌐 Browser<br/>(Next.js frontend)"] --> B["🔐 Session cookie<br/>(auth check)"]
    B --> C["🛣️ API Routes<br/>(Next.js Route Handlers)"]
    C --> D[("🗄️ SQLite<br/>(Prisma ORM)")]
    C -->|recipe routes only| E["🧠 Google Gemini API<br/>(server-side)"]
    E --> C
    C --> A
```

### Generate-recipe flow

```mermaid
flowchart TD
    A[User adds ingredients + options] --> B[Click Generate recipe]
    B --> C[Browser sends payload to API route]
    C --> D[Session cookie validated]
    D --> E[Input validated with Zod]
    E --> F[Prompt built + Gemini called]
    F --> G[Gemini returns structured JSON]
    G --> H[JSON validated with Zod<br/>one retry if invalid]
    H --> I[Recipe saved to SQLite<br/>(recipes, ingredients, steps)]
    I --> J[Recipe returned to browser]
    J --> K[Animated recipe card rendered]
```

---

## 🛠️ Implementation Details

The repository is the source of truth. Here is how the main pieces fit together.

### Project structure

```text
pantrychef-ai/
├── app/                          # Next.js App Router pages & API routes
│   ├── (auth)/                   # register, login, logout pages
│   ├── (app)/                    # dashboard, pantry, recipes, favourites
│   └── api/                      # route handlers (auth, pantry, recipes)
├── components/                   # React UI components
│   ├── ui/                       # base UI primitives
│   ├── recipe-card.tsx           # animated recipe card
│   ├── ingredient-tags.tsx       # tag input for ingredients
│   └── language-toggle.tsx       # EN / BM switch
├── lib/                          # shared utilities
│   ├── prisma.ts                 # Prisma client singleton
│   ├── auth.ts                   # session cookie helpers
│   ├── gemini.ts                 # Gemini API client (server-side only)
│   ├── prompts.ts                # recipe prompt builders (EN / BM)
│   └── validators.ts             # Zod schemas
├── prisma/                       # Prisma schema & migrations
│   └── schema.prisma             # 6-table database schema
├── public/                       # static assets
├── .env.example                  # environment variable template
├── middleware.ts                 # route protection
├── next.config.js                # Next.js config
├── package.json                  # dependencies & scripts
├── tailwind.config.ts            # Tailwind config
└── README.md                     # this file
```

### How it works

- **Authentication** — users register with email and password (minimum 8 chars); passwords are stored as bcrypt hashes; sessions use signed httpOnly cookies; private routes reject unauthenticated requests via middleware.
- **Ingredient & pantry handling** — ingredients are entered as tags; the pantry table stores user items persistently; loading the pantry populates the generator in one click.
- **Preferences & validation** — diet, allergies, cook time, servings and difficulty are collected and validated server-side with Zod before reaching the AI.
- **AI integration** — only recipe API routes call the Google Gemini API; the key lives server-side in an environment variable and never reaches the browser. Gemini returns structured JSON in a fixed shape (title, story, ingredients, steps, calories, tips).
- **Recipe storage** — recipes, ingredients and steps are stored as relational rows in SQLite, not as a text blob, so they can be listed, filtered and remixed.
- **Surprise & remix modes** — Surprise asks Gemini for an unusual fusion idea; Remix sends the original recipe plus the remix type (cuisine, spicier, healthier, cheaper) and links the result via `parent_recipe_id`.
- **Language** — an EN/BM dictionary drives interface text; recipe language is set in the Gemini prompt and remembered per account.
- **Animated feedback** — Framer Motion drives the generate-loading state, tag additions and recipe-card entrances; reduced motion is respected.

---

## 💻 Technology Stack

| Category | Technology | Purpose |
|---|---|---|
| **Application** | Next.js (React) | Full-stack web framework, frontend + API routes |
| **Styling & animation** | Tailwind CSS, Framer Motion | UI styling and animated transitions |
| **Authentication** | bcrypt + signed httpOnly session cookie | Register/login/logout, route protection |
| **Database** | SQLite via Prisma ORM | Users, pantry items, recipes, favourites in one local file |
| **AI** | Google Gemini API | Recipe generation, surprise and remix (server-side only) |
| **Validation** | Zod | User input and AI JSON validation |
| **Language** | EN / BM text dictionary | Interface text; recipe language via prompt |
| **Runtime** | Node.js 20+ | Application runtime |

---

## 🗄️ Database Schema

Six tables managed by Prisma, all in a single SQLite file:

| Table | Key Columns | Purpose |
|---|---|---|
| `users` | id, email (unique), password_hash, display_name, language, created_at | Accounts and language preference |
| `pantry_items` | id, user_id, name, created_at | Saved pantry ingredients per user |
| `recipes` | id, user_id, parent_recipe_id, mode, title, story, diet, allergies, servings, difficulty, cook_minutes, calories_per_serving, chef_tips, created_at | Generated recipes; `parent_recipe_id` links remixes |
| `recipe_ingredients` | id, recipe_id, name, quantity, substitution, is_from_user | Ingredient lines per recipe |
| `recipe_steps` | id, recipe_id, step_number, instruction | Numbered cooking steps |
| `favourites` | user_id, recipe_id, saved_at | Many-to-many link of saved recipes |

**Relationships:** one user has many pantry items, recipes and favourites; one recipe has many ingredients and steps; a recipe can have many remixes via `parent_recipe_id`; users and recipes are many-to-many through favourites; deletes cascade.

---

## 🧠 AI Integration

Recipe generation runs exclusively on the server, so the Gemini API key never reaches the browser.

**Expected JSON from Gemini:**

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

**Prompt rules:**

- Use listed ingredients plus basic staples only (salt, oil, water, common spices); mark staples with `is_from_user = false`.
- Follow the chosen diet, never include a declared allergen, and respect time, servings and difficulty.
- Write the whole recipe in the selected language (English or Bahasa Melayu).
- Surprise mode requests an unusual fusion idea. Remix mode sends the original recipe and the remix type.

**Design decisions:**

- Gemini is server-only — API key stays out of the browser; model name is environment-variable driven.
- Recipes stored as relational rows, not a text blob, enabling listing, filtering and remixing.
- SQLite keeps setup to a single file — no separate database server needed.
- Every generated recipe is stored; favourites are link rows, so saving/unsaving never copies or deletes data.

---

## 🚧 Challenges Faced

- **Getting structured JSON from the LLM** — pairing Gemini output with Zod validation and a single retry on invalid responses.
- **Balancing AI flexibility with dietary safety** — enforcing diet and allergen rules in the prompt while allowing creative recipes.
- **Bilingual recipe output** — keeping interface and generated recipes consistent across English and Bahasa Melayu.
- **Storing remix relationships** — linking remixes to originals via `parent_recipe_id` without duplicating recipe data.
- **Keeping setup frictionless** — using SQLite so a marker can run the project with `npm install` and no database server.
- **Animated feedback without blocking** — Framer Motion loading states that respect reduced-motion preferences.

---

## 🗺️ Future Roadmap

The following are planned improvements, not yet implemented:

- **🔹 Photo ingredient recognition** — upload a pantry photo and extract ingredients via vision.
- **🔹 AI-generated dish images** — visual previews alongside generated recipes.
- **🔹 Shopping lists** — auto-generate missing-ingredient lists for recipes.
- **🔹 Social login** — Google or other OAuth providers alongside email/password.
- **🔹 Sharing, rating & commenting** — community features around recipes.
- **🔹 Native mobile apps** — React Native or PWA for on-the-go cooking.
- **🔹 More languages** — expand beyond English and Bahasa Melayu.

---

## ⚡ Quick Start

### 🚀 Try the live demo

No setup needed — try it right now:

**https://pantry-chef-ai-nu.vercel.app/**

Register, add ingredients, and generate a recipe with the Google Gemini API.

### 🛠️ Run it locally

#### Prerequisites

- **Node.js 20 or newer** (check with `node -v`)
- **npm** (comes with Node.js)
- A free **Gemini API key** ([Google AI Studio](https://aistudio.google.com/apikey))

### 1. Clone the repository

```bash
git clone <your-repository-url> pantrychef-ai
cd pantrychef-ai
```

### 2. Install dependencies

```bash
npm install
```

### 3. Get a Gemini API key

1. Open [Google AI Studio](https://aistudio.google.com/apikey) and sign in.
2. Click **Create API key** and copy it.

### 4. Configure environment variables

Copy the example file and edit it:

```bash
# macOS / Linux / Git Bash
cp .env.example .env

# Windows Command Prompt
copy .env.example .env
```

Fill in `.env`:

```env
GEMINI_API_KEY="paste-your-key-here"
GEMINI_MODEL="gemini-2.5-flash"
DATABASE_URL="file:./dev.db"
SESSION_SECRET="replace-with-a-long-random-string"
```

> ⚠️ Never commit `.env` — it is listed in `.gitignore`.

### 5. Create the database

```bash
npx prisma migrate dev
```

This creates the SQLite file and all six tables.

### 6. Start the app

```bash
npm run dev
```

Open **http://localhost:3000** in your browser.

### Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the app in development mode |
| `npm run build` then `npm start` | Build and run the production version |
| `npx prisma studio` | Open a visual viewer for the database |
| `npx prisma migrate reset` | Delete all data and recreate the database |

---

## 📄 License

This project was developed for the **SDT 2143 Mini AI Hackathon** at the German-Malaysian Institute (GMI), theme: AI for Productivity.
