<div align="center">
  <img src="./src/assets/minddo%20logo.png" alt="Minddo Logo" width="240" />
  <p><strong>An all-in-one personal life-management PWA &amp; smart action assistant</strong></p>
  <p>
    Tasks | Habits | Calendar | Meal Planner | Grocery &amp; Budget | Expenses | Notes | Brain Dump | <strong>Sam (Smart Action Manager)</strong>
  </p>

  <p>
    <a href="https://minddo-tau.vercel.app/login"><strong>Live App</strong></a>
    &nbsp;|&nbsp;
    <a href="https://minddo-tau.vercel.app/privacy">Privacy Policy</a>
    &nbsp;|&nbsp;
    <a href="https://minddo-tau.vercel.app/delete-account">Delete Account</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-7-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 7" />
    <img src="https://img.shields.io/badge/Redux_Toolkit-State-764ABC?style=for-the-badge&logo=redux&logoColor=white" alt="Redux Toolkit" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
    <img src="https://img.shields.io/badge/Supabase-Auth_%26_DB-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
    <img src="https://img.shields.io/badge/PWA-Installable-703CEB?style=for-the-badge" alt="PWA Installable" />
  </p>
</div>

---

## Table of Contents

- [About Minddo](#about-minddo)
- [Live App and Play Store Testing](#live-app-and-play-store-testing)
- [Key Features](#key-features)
- [Meet Sam (Smart Action Manager)](#meet-sam-smart-action-manager)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database Setup (Supabase)](#database-setup-supabase)
- [Deployment](#deployment)
- [Privacy and Account Deletion](#privacy-and-account-deletion)
- [Current Status and Roadmap](#current-status-and-roadmap)

---

## About Minddo

**Minddo** is a personal productivity and life-management Progressive Web App (PWA) designed to replace scattered to-do lists, grocery notes, meal planners, habit trackers, and expense sheets with one calm, unified workspace.

It pairs fast local-first UX with **Supabase** cloud persistence (protected by Row Level Security) and **Sam (Smart Action Manager)** -- a natural-language assistant that works locally first without requiring any paid AI API.

---

## Live App and Play Store Testing

- **Live Web / PWA:** https://minddo-tau.vercel.app/login
- **Explore Demo:** One-click local-only demo sandbox (no account required, resets cleanly on Exit or fresh Explore Demo).
- **Google Play Store Status:** Currently in **closed testing / production readiness** with PWA manifest, service worker offline app shell (`public/sw.js`), mobile-first navigation, privacy policy, and in-app account deletion.

---

## Key Features

### Daily Planning and Focus
- **One-Screen Sign-In:** Clean, no-scroll two-column desktop / compact mobile sign-in layout with email/password validation, show/hide password toggle, Supabase password reset (`Forgot password?`), Explore Demo, and Sign Up links.
- **Dashboard and Weekly Reset:** Live stats matching Tasks and Habits (Total, Done, Active, High, Overdue), Today's Tasks, non-duplicating Priority Tasks, Today's Habits, and a Weekly Reset review dialog.
- **Tasks (List and Kanban Board):** Priorities, due dates/times (timezone-aware), categories, repeat rules, subtasks, drag-and-drop Kanban board (`To Do`, `In Progress`, `Done`), Focus Mode timer, swipe actions on mobile, and feedback toasts with Undo delete.
- **Calendar:** Monthly, weekly, and daily views synced to user timezone.
- **Reminders and Notification Center:** Non-looping reminder toasts, unread badge counts, Mark all read / Clear all, and browser notification permission requested only after user action.

### Home, Health, and Finance
- **Meal Planner and Recipe Cache:** Weekly breakfast/lunch/dinner/snack planner with fuzzy dish matching, typo handling, overwrite confirmation when a slot is occupied, one-click ingredient export to Grocery, and a shared multi-cuisine recipe cache (local + Supabase `recipe_cache` + seeded starter dishes).
- **Grocery List and Budget:** Weekly and monthly lists, realtime Supabase sync with optimistic deduplication, duplicate notices, and weekly budget vs. spend chart formatted in the user's currency.
- **Expenses and Income:** Unified category taxonomy (`Groceries`, `Food & Dining`, `Bills`, `Transport`, `Health`, `Shopping`, `Entertainment`, `Home`, `Baby`, `Other`), monthly summaries, weekly trend chart, and filterable transaction list with Clear filters recovery. *(Receipt OCR extraction is prepared/planned for a future live provider.)*
- **Habits and Streaks:** Daily, weekday, weekend, and custom-day habits with targets (e.g., `2L`, `20 pages`, `8000 steps`), future-day completion lock, pause/resume, delete confirmation with Undo toast, and shared Dashboard/Habits count selectors.
- **Notes and Brain Dump:** Rich markdown rendering identically in Note cards and View modals (`#` headings, `**bold**`, `*italic*`, `~~strikethrough~~`, `- [ ]` / `- [x]` checklists, bullet/numbered lists, inline code, fenced code blocks, clickable links, and bare URLs), file/image attachments, delete confirmation with Undo toast, and Brain Dump quick capture.

### Localization, Accessibility, and Theme
- **Country, Timezone, and Currency:** Searchable selector covering 46 countries and 41 ISO currencies (including 3-decimal `KWD`, `OMR`, `BHD` and 0-decimal `JPY`), powered by `Intl.NumberFormat` and `Intl.DateTimeFormat`. Changing currency displays existing amounts without silently converting stored numbers.
- **Light and Dark Mode:** Adapted purple/teal palette with a clean white `minddo` wordmark in dark mode and high-contrast text across views.
- **Font Size Preference:** Saved `Small` / `Medium` / `Large` CSS scale applied app-wide.
- **Local-Only Demo Mode:** Runs entirely in an isolated browser `localStorage` namespace (`minddo.demo.*` and `tm.demo.*`) relative to today. Demo changes never touch Supabase or any real user account and reset cleanly on Exit Demo or fresh Explore Demo.
- **Installable PWA:** Responsive desktop sidebar (with Sam AI shortcut) + mobile bottom navigation, pull-to-refresh, floating quick-add button, offline shell caching, and updateable service worker.

---

## Meet Sam (Smart Action Manager)

<div align="left">
  <img src="./public/sam-avatar.png" alt="Sam Avatar" width="56" height="56" />
</div>

**Sam** is Minddo's assistant, available on `/sam` (or `/command-center`), in the desktop sidebar, and via the floating Sam button.

### How Sam Works
- **Local-first natural multi-intent parser (no paid OpenAI required):** Segments messages into independent clauses first (commas, `and`, semicolons, newlines, ` + `, and sentence boundaries) and classifies each clause using priority rules across **Tasks, Meals, Habits, Expenses, Grocery, and Notes** (e.g., `"Book dentist tomorrow 10, cook biryani tomorrow lunch, track yoga every morning, paid AED25 taxi"` -> 4 separate editable preview cards).
- **Safe editable confirmation cards:** Read-only questions never mutate data. Write actions produce editable preview cards with duplicate warnings (tasks, habits, grocery, expenses, meals, notes), meal-slot overwrite prompts, and Undo/Cancel feedback.
- **Recipes and compound requests:** Direct recipe asks (`"Pasta recipe"`, `"Sadya recipe"`) and compound requests (`"Give me a chicken pasta recipe for dinner tomorrow and add its ingredients to my grocery list"`) return structured recipe cards with ingredients, steps, prep/cook times, servings, and one-click Grocery export.
- **Voice input:** Uses the browser's Web Speech API so you can dictate and edit before sending.
- **Free server-side fallback (optional):** Only when local parsing or the recipe cache misses, `/api/sam` and `/api/recipe` can call free-tier **Gemini** (`GEMINI_API_KEY`) with **Groq** (`GROQ_API_KEY`) backup via server-side environment variables and a fair daily per-user quota. Paid OpenAI is not required.

---

## Screenshots

Mobile captures from `public/screenshots/`:

| Dashboard | Sam AI | Tasks | Habits |
| :---: | :---: | :---: | :---: |
| <img src="./public/screenshots/mobile-1-dashboard.jpg" alt="Minddo Mobile Dashboard" width="180" /> | <img src="./public/screenshots/mobile-2-sam.jpg" alt="Minddo Mobile Sam AI" width="180" /> | <img src="./public/screenshots/mobile-3-tasks.jpg" alt="Minddo Mobile Tasks" width="180" /> | <img src="./public/screenshots/mobile-4-habits.jpg" alt="Minddo Mobile Habits" width="180" /> |

| Meal Planner | Grocery | Calendar | Notes |
| :---: | :---: | :---: | :---: |
| <img src="./public/screenshots/mobile-5-meal-planner.jpg" alt="Minddo Mobile Meal Planner" width="180" /> | <img src="./public/screenshots/mobile-6-grocery.jpg" alt="Minddo Mobile Grocery" width="180" /> | <img src="./public/screenshots/mobile-7-calendar.jpg" alt="Minddo Mobile Calendar" width="180" /> | <img src="./public/screenshots/mobile-8-notes.jpg" alt="Minddo Mobile Notes" width="180" /> |

---

## Architecture

```text
                    +---------------------------------------------------+
                    |              Minddo PWA (React 19)                |
                    |   Dashboard | Tasks | Calendar | Habits | Meals   |
                    |   Grocery | Expenses | Notes | Brain Dump | Sam   |
                    +-------------------------+-------------------------+
                                              |
                   +--------------------------+--------------------------+
                   |                                                     |
                   v                                                     v
+-------------------------------------+               +-------------------------------------+
|        Redux Toolkit Store          |               |   Sam Orchestrator (samService.js)  |
|   7 Slices: tasks, notes, grocery,  |<-- Confirm ---|   1. Clause-first Local Parser      |
|   habits, meals, expenses, profile  |    Cards      |      (commandParserService.js)      |
+------------------+------------------+               |   2. Recipe Cache (local + seeded   |
                   |                                  |      + Supabase recipe_cache)       |
     +-------------+-------------+                    +------------------+------------------+
     |                           |                                       |
     v                           v                                       | Optional server fallback
+-------------------+   +-------------------+                            | (cache miss / free quota)
|     Supabase      |   |  Local Demo /     |                            v
| Auth, PostgreSQL, |   |  Browser Storage  |               +-------------------------+
| RLS & Realtime    |   |  (minddo.demo.*)  |               | Vercel API              |
| (real users only) |   |  (zero DB calls)  |               | /api/sam & /api/recipe  |
+-------------------+   +-------------------+               | -> server/samBackend.js |
                                                            +------------+------------+
                                                                         |
                                                                         v
                                                            +-------------------------+
                                                            | Free-Tier AI Providers  |
                                                            | Gemini (primary)        |
                                                            | Groq (backup)           |
                                                            +-------------------------+
```

### How the Layers Work Together
1. **Shared State Layer (`Redux Toolkit`):** All 7 feature slices update immediately across Dashboard, lists, and Sam confirmations without page reloads.
2. **Real Users vs. Local Demo Isolation:** Authenticated users persist to Supabase PostgreSQL with **Row Level Security (RLS)**. Demo Mode runs strictly inside local `minddo.demo.*` keys with zero Supabase reads or writes.
3. **Local-First Sam & Recipe Cache:** `commandParserService.js` parses multi-intent natural language locally and instantaneously. `recipeService.js` checks `localStorage` -> shared Supabase `recipe_cache` -> seeded starter dishes before ever calling `/api/recipe`.
4. **Server-Side AI Boundary:** Optional free-tier keys (`GEMINI_API_KEY`, `GROQ_API_KEY`) live exclusively in server environment variables (`api/sam.js`, `api/recipe.js`, `server/samBackend.js`). Keys are never placed in frontend bundles or `VITE_` variables.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite 7, React Router 7 |
| **Styling and UI** | Tailwind CSS 4, Lucide React |
| **State Management** | Redux Toolkit, React Redux |
| **Interactions and Charts** | `@dnd-kit`, `react-big-calendar`, `recharts`, `date-fns` |
| **Backend and Security** | Supabase (Auth, PostgreSQL, Realtime, Row Level Security) |
| **Sam AI and Serverless** | Local clause-first parser, Vercel Functions (`/api/sam`, `/api/recipe`), optional server-side Gemini / Groq free tier, Web Speech API |
| **PWA** | `vite-plugin-pwa`, custom service worker (`public/sw.js`) |

---

## Project Structure

```text
Minddo/
├── api/
│   ├── recipe.js                 # Vercel serverless endpoint for cached/generated recipes
│   └── sam.js                    # Vercel serverless endpoint for optional AI fallback
├── server/
│   └── samBackend.js             # Server-side Gemini/Groq handler with fair daily quota
├── public/
│   ├── screenshots/              # Mobile app screenshots
│   ├── manifest.webmanifest      # PWA manifest
│   └── sw.js                     # Offline shell service worker
├── src/
│   ├── components/               # Shared UI (Layout, Sidebar, GroceryList, Notes, TaskList, UniversalCommandCenter, ErrorBoundary)
│   ├── data/                     # Starter multi-cuisine seeded recipes
│   ├── demo/                     # Local-only demo seed & session lifecycle
│   ├── hooks/                    # Custom hooks (useVoiceInput)
│   ├── pages/                    # Route pages (Dashboard, Tasks, Habits, Calendar, Meals, Grocery, Expenses, Notes, BrainDump, Sam, Settings, Profile, Login, Privacy, DeleteAccount)
│   ├── redux/                    # Store, 7 slices, shared habit & Weekly Reset selectors
│   ├── reminders/                # ReminderCenter toast scheduler
│   ├── services/                 # Sam orchestrator, command parser, recipe cache, chat persistence, unit tests
│   └── utils/                    # Date/timezone helpers, locale data, markdown renderer, notifications, subtasks
├── supabase_schema.sql           # Core PostgreSQL tables, triggers & RLS policies
├── supabase_locale_migration.sql # Optional profile locale columns migration
├── supabase_recipe_cache.sql     # Shared recipe_cache table DDL
├── vercel.json                   # Vercel SPA + /api rewrite rules
└── vite.config.js                # Vite + Tailwind + PWA + local dev middleware
```

---

## Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/Thehsina/Minddo.git
cd Minddo
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Create a `.env.local` file in the project root (see [Environment Variables](#environment-variables) below).

### 4. Run locally
```bash
npm run dev
```

### Scripts
```bash
npm run build   # Build production bundle
npm run preview # Preview production build locally
npm run lint    # Run ESLint
```

---

## Environment Variables

Do **not** commit real secrets or `.env.local` to Git. Never put AI provider keys or demo credentials in `VITE_` variables.

```env
# Supabase (Frontend public client config for real user auth, DB & realtime)
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Optional SERVER-ONLY keys (configure in Vercel Project Settings, never with VITE_ prefix)
# Used only when local Sam parsing or recipe cache misses
GEMINI_API_KEY=your_gemini_api_key
GROQ_API_KEY=your_groq_api_key
```

> **Security Note:** `VITE_GEMINI_API_KEY`, `VITE_DEMO_EMAIL`, and `VITE_DEMO_PASSWORD` are intentionally **not** used. Demo Mode is 100% local-only with no shared credentials, and AI keys belong strictly in server-side environment variables.

---

## Database Setup (Supabase)

1. Create a project in [Supabase](https://supabase.com/).
2. Open the **SQL Editor** and run [`supabase_schema.sql`](./supabase_schema.sql).
   - Creates `profiles`, `tasks`, `task_subtasks`, `notes`, `grocery`, `habits`, `habit_completions`, `meals`, `expenses`, and `sam_messages`.
   - Sets up `handle_new_user` signup trigger and enables **Row Level Security (RLS)** on every table.
   - Enables Supabase Realtime on `grocery`.
3. Optionally run [`supabase_locale_migration.sql`](./supabase_locale_migration.sql) for persisted country/timezone/currency preferences, and [`supabase_recipe_cache.sql`](./supabase_recipe_cache.sql) for the shared `recipe_cache` table.

---

## Deployment

Minddo is configured for **Vercel** via [`vercel.json`](./vercel.json), routing `/api/*` to serverless functions and serving the SPA for all client routes.

1. Push to GitHub and import into Vercel.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (and optional server-only `GEMINI_API_KEY` / `GROQ_API_KEY`) in Vercel Project Settings.
3. Deploy.

---

## Privacy and Account Deletion

- **Privacy Policy:** Available from Sign-In and Settings at `/privacy` (https://minddo-tau.vercel.app/privacy).
- **Delete Account:** Available from Sign-In and Settings at `/delete-account` (https://minddo-tau.vercel.app/delete-account) with confirmation and clear warning before permanent removal.
- **Sam AI Privacy:** Only the text needed for parsing or recipe lookup is sent to optional server-side AI providers on cache misses.

---

## Current Status and Roadmap

- **Live today:** One-screen Sign-In with password reset, local-only Demo Mode, Dashboard & Weekly Reset, Tasks (List, Kanban Board, Focus Mode, Undo delete toast), Calendar, Habits (targets, future-day lock, delete confirm + Undo), Meal Planner & Recipe Cache, Grocery List & Budget, Unified Expenses & Income, Notes (full markdown + attachments + delete confirm + Undo), Brain Dump, Reminders & Notification Center, Global Country / Timezone / Currency, Light/Dark Mode (white logo in dark mode), Font Size scale, PWA install & offline app shell, and Sam (clause-first natural multi-intent parser, voice input, editable confirmation cards, free-tier server fallback).
- **Planned:**
  - Live Vision AI / OCR integration for the Expenses receipt upload flow (`src/services/receiptParserService.js`).
  - Household/family sharing for grocery lists and meal plans.
