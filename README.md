<div align="center">

# 👨‍🍳 PantryChef AI

### Turn the ingredients you already have into a recipe

**Type what you have, choose your diet, allergies and time, and get a recipe in English or Bahasa Melayu.**

![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%2B%20Firestore-DD2C00?logo=firebase&logoColor=white)
![Gemini](https://img.shields.io/badge/AI-Google%20Gemini-8E75B2?logo=googlegemini&logoColor=white)
![Vitest](https://img.shields.io/badge/Tests-Vitest-6E9F18?logo=vitest&logoColor=white)

**[Try the live app](https://pantry-chef-ai-nu.vercel.app/)**

</div>

---

## 📌 About

Deciding what to cook takes time, and recipe sites often assume ingredients you don't have. PantryChef AI starts from your ingredients instead and writes a recipe around them.

It began as a project for the SDT 2143 Mini AI Hackathon at the German-Malaysian Institute (GMI), and is now being developed for real users.

| Name | Role | GitHub |
|---|---|---|
| Wan Adam Haikal | Full-Stack / Documentation | [@dambeepbeep](https://github.com/dambeepbeep) |

---

## ✨ What it does

- **🤖 Recipes from your ingredients:** choose a diet (vegetarian, vegan, halal or gluten-free), allergies, time, servings and difficulty.
- **⚠️ Diet and allergy checks:** each recipe is checked for known foods in English and Malay. A recipe that breaks your limits is corrected once or refused.
- **🌐 English or Bahasa Melayu recipes:** the recipe comes in the language you choose. The menus and buttons are in English only.
- **📚 My recipes:** browse and reopen everything you've created.
- **❤️ Favourites:** keep the recipes you like in one list.
- **🔐 Your account:** sign up with a confirmed email, reset a forgotten password, or delete your account and recipes.
- **🚦 Daily limits:** by default, 10 recipes per person and 50 across the whole app each day, to control AI costs.
- **🔞 Adults only:** new users confirm they are 18 or older, as Google's Gemini API terms require.

> **Food safety:** the check works from a list of food names, so it can miss unusual foods, brand names and hidden ingredients. It can't confirm that food is halal-certified. Always read the label.

---

## 🏗️ How it works

```mermaid
flowchart TD
    A["Browser sends ingredients and limits"] --> B["Server checks the sign-in and the input"]
    B --> C{"Do the ingredients break the limits?"}
    C -->|Yes| D["Explain what to change"]
    C -->|No| E["Count it towards today's limit"]
    E --> F["Google Gemini writes the recipe"]
    F --> G{"Valid, and safe for the limits?"}
    G -->|"No, first try"| F
    G -->|"No, second try"| H["Refuse and explain"]
    G -->|Yes| I["Save it and show it"]
```

- **AI key:** Gemini is only called from the server, so the key never reaches the browser.
- **Sign-in:** Firebase Authentication handles passwords. The server then sets a signed, `httpOnly` session cookie that lasts 7 days.
- **Data access:** the browser never reads the database directly. Every request goes through the server, which only uses the signed-in person's own data.
- **Validation:** Zod checks both what people enter and what Gemini returns.

### Where data is stored

The live app uses **Firebase**. For local development you can use **SQLite** through Prisma, which needs no cloud account. `NEXT_PUBLIC_APP_BACKEND` chooses between them.

| Firestore location | Contents |
|---|---|
| `users/{uid}` | Name, email, language, date joined |
| `users/{uid}/recipes/{recipeId}` | The recipe and the choices used to make it |
| `users/{uid}/favourites/{recipeId}` | When it was added to favourites |
| `users/{uid}/usage/{date}` | Recipes that person created that day |
| `usage/{date}` | Recipes created that day across the app |

The SQLite tables are in [`prisma/schema.prisma`](prisma/schema.prisma). They include a pantry table that the app doesn't use yet.

### Project structure

```text
src/
├── app/
│   ├── (public)/     # register, sign in, reset password, privacy
│   ├── (private)/    # recipe kitchen, my recipes, account
│   └── api/          # sign-in, recipes, favourites, account deletion
├── components/       # forms, recipe views, menu
└── lib/
    ├── firebase/     # Firebase sign-in, sessions, recipes, account
    └── recipe/       # prompt, Gemini, validation, safety checks, daily limit
prisma/               # SQLite schema and migration for local use
tests/                # unit and integration tests
```

---

## ⚡ Run it locally

You need **Node.js 22** and a [Gemini API key](https://aistudio.google.com/apikey).

1. Get the code and install the packages:

   ```bash
   git clone https://github.com/dambeepbeep/PantryChef-AI.git
   cd PantryChef-AI
   npm install
   ```

2. Copy `.env.example` to `.env`, then set these values:

   | Setting | Value |
   |---|---|
   | `NEXT_PUBLIC_APP_BACKEND` | `sqlite` |
   | `GEMINI_API_KEY` | Your key |
   | `GEMINI_MODEL` | A Gemini text model your key can use |
   | `SESSION_SECRET` | A random string of at least 32 characters |

3. Create the local database and start the app:

   ```bash
   npm run db:migrate
   npm run dev
   ```

4. Open **http://localhost:3000**.

Email confirmation, password reset and the app-wide daily limit need Firebase, so they don't apply with SQLite. Never commit `.env`; Git already ignores it.

### Using Firebase

Set `NEXT_PUBLIC_APP_BACKEND` to `firebase` and fill in the `NEXT_PUBLIC_FIREBASE_*` values. For server access, use `GOOGLE_APPLICATION_CREDENTIALS` on your computer or `FIREBASE_SERVICE_ACCOUNT_JSON` on Vercel. [`.env.example`](.env.example) explains each one.

### Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the app for development |
| `npm test` | Run the unit and integration tests |
| `npm run build`, then `npm start` | Build and run the production version |
| `npm run db:studio` | Look inside the local database |

Some tests use the local database, so run `npm run db:migrate` before `npm test`.

---

## 🗺️ What's next

**Before inviting the first users**
- Browser tests, with all tests running on GitHub
- Installing the app on a phone from the browser
- A feedback link

**Ideas for later**
- A saved pantry
- Menus and buttons in Bahasa Melayu
- Recipe variations, such as spicier or cheaper
- Finding ingredients from a photo

---

## 📄 Credits

Developed for the **SDT 2143 Mini AI Hackathon** at the German-Malaysian Institute (GMI). Theme: AI for Productivity.
