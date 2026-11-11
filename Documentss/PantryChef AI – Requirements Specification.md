# PantryChef AI – Requirements Specification

Nov 6, 2026

## 1. Project Overview

**PantryChef AI** is a web application that turns the ingredients a person already has into a complete, tailored recipe using the Google Gemini API.

- **Hackathon theme:** AI for Productivity, with creative features (a "Surprise me" twist and recipe remix).
- **Problem:** Students and busy people lose time deciding what to cook, search recipe sites that assume ingredients they do not have, and end up wasting food.
- **Solution:** The user types what they have, sets simple limits (diet, time, servings, difficulty), and gets a usable recipe in seconds that they can save and reuse.
- **User role:** one role, the *Registered User*. Visitors who are not logged in only see the landing, register and login pages.
- **Platform and stack:** web app built with Next.js (React), SQLite database, Gemini API. Interface and recipes are available in English and Bahasa Melayu.

## 2. Functional Requirements

Priority: **Must** = needed for a working prototype, **Should** = adds value if time allows.

| ID | Feature | What the user can do | Priority |
| --- | --- | --- | --- |
| FR-01 | Register | Create an account with display name, email and password (minimum 8 characters). Duplicate emails are rejected. | Must |
| FR-02 | Login / Logout | Log in with email and password, stay logged in during the session, and log out. | Must |
| FR-03 | Enter ingredients | Type an ingredient and press Enter to add it as a tag; remove tags; at least one ingredient is required to generate. | Must |
| FR-04 | Pantry list | Save ingredients to a personal pantry; add and remove pantry items; the list persists between sessions. | Must |
| FR-05 | Use pantry | Load all pantry items into the generator with one click. | Should |
| FR-06 | Preferences | Choose diet (None, Halal, Vegetarian, Vegan), list allergies, set maximum cooking time (15, 30, 45 or 60 min), servings (1 to 8) and difficulty (Easy, Medium, Hard). | Must |
| FR-07 | Generate recipe | Get an AI recipe with title, short story, ingredient list with quantities, numbered steps, cooking time, difficulty, estimated calories per serving, ingredient substitutions and chef tips. | Must |
| FR-08 | Surprise me | Generate a creative fusion recipe from the same ingredients with one button. | Should |
| FR-09 | Remix recipe | Re-generate a recipe as a different cuisine, spicier, healthier or cheaper version. The remix is linked to the original. | Should |
| FR-10 | Save favourite | Mark a generated recipe as a favourite and unmark it. | Must |
| FR-11 | Saved recipes | View the list of saved recipes, open one in full, and remove it. | Must |
| FR-12 | Language toggle | Switch the interface and the generated recipe language between English and Bahasa Melayu; the choice is remembered on the account. | Should |
| FR-13 | Error handling | See a friendly message and a retry option if the AI fails, times out, returns unusable output, or the API limit is reached. | Must |
| FR-14 | Animated feedback | See an animated loading state while the recipe is generated, and smooth transitions for tags and recipe cards. | Should |

## 3. Non-Functional Requirements

| ID | Category | Requirement |
| --- | --- | --- |
| NFR-01 | Security | Passwords are stored only as bcrypt hashes, never as plain text. |
| NFR-02 | Security | The Gemini API key lives only in a server-side environment file and is never sent to the browser or committed to Git. |
| NFR-03 | Access control | Pantry, recipes and favourites are private; API routes reject requests from users who are not logged in and never return another user's data. |
| NFR-04 | Performance | Recipe generation targets a response within 20 seconds; other pages load within 3 seconds on a local machine. |
| NFR-05 | Usability | Layout works on phone and desktop widths; animations are disabled when the device asks for reduced motion. |
| NFR-06 | Reliability | The AI response must be structured JSON that passes validation before it is shown or saved; an invalid response is retried once. |
| NFR-07 | Safety | Each recipe shows a notice that calories are estimates and that users must check ingredients against their own allergies. The AI is instructed to exclude declared allergens. |
| NFR-08 | Input validation | All inputs are validated on the server (length, empty values, allowed options) to block malformed data. |
| NFR-09 | Portability | The project runs locally with Node.js, `npm install` and SQLite, with no separate database server (see README). |

## 4. Scope Limits and Assumptions

**Out of scope for this prototype**

- Recognising ingredients from photos
- AI-generated dish images
- Shopping lists and missing-ingredient lists
- Admin role or admin dashboard
- Google or social login
- Sharing, rating or commenting on recipes
- Native mobile apps

**Assumptions**

- The user has an internet connection, because recipes come from the Gemini API.
- The free Gemini tier has rate limits, so very frequent requests may be refused (handled by FR-13).
- Recipes and calorie values are AI-generated and are not checked by a nutritionist.
- Only English and Bahasa Melayu are supported.
