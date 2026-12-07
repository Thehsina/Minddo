<div align="center">
  <img src="./src/assets/minddo%20logo.png" alt="Minddo" width="260" />
  <p><strong>An all-in-one personal life-management workspace &amp; intelligent assistant</strong></p>
  <p>
    Tasks • Habits • Calendar • Meal Planner • Grocery &amp; Budget • Expenses • Notes • Brain Dump • <strong>Sam (Smart Action Manager)</strong>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-7-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/Redux_Toolkit-State-764ABC?style=for-the-badge&logo=redux&logoColor=white" alt="Redux Toolkit" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Supabase-Auth_%26_DB-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
    <img src="https://img.shields.io/badge/PWA-Installable-703CEB?style=for-the-badge" alt="PWA Ready" />
  </p>
</div>

---

## Table of Contents

- [About Minddo](#about-minddo)
- [Key Features](#key-features)
- [Meet Sam (Smart Action Manager)](#meet-sam-smart-action-manager)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database Setup (Supabase)](#database-setup-supabase)
- [Deployment](#deployment)
- [Current Status & Roadmap](#current-status--roadmap)

---

## About Minddo

**Minddo** is an all-in-one personal productivity and life-management application built to reduce the mental load of juggling everyday responsibilities across scattered apps.

Instead of managing separate tools for to-do lists, grocery shopping, meal prep, habit tracking, expenses, and notes, Minddo brings them into one unified workspace—connected to **Sam (Smart Action Manager)**, an in-app assistant that helps you check your schedule and organize daily life using natural language.

### What Makes Minddo Different?
- **Life-management workspace, not just a task app:** Connects tasks, habits, calendar, meals, groceries, expenses, notes, and reminders in one place.
- **Connected workflows:** Planned meals can feed ingredients directly into your weekly grocery list, grocery spending connects to your weekly budget, and Brain Dump turns raw thoughts into structured tasks or grocery items.
- **Built-in assistant (Sam):** Ask questions about your day or add items across modules without manually clicking through every page.
- **Resilient storage:** Uses **Supabase** (with Row Level Security) for cloud persistence and includes a graceful `localStorage` fallback so the app stays usable even without Supabase configured.

---

## Key Features

### Daily Planning & Focus
- **Dashboard & Weekly Reset:** Daily snapshot of active, completed, and overdue tasks, high-priority items, and habits—plus a **Weekly Reset** summary view highlighting weekly progress, streaks, and grocery spend.
- **Tasks (List & Kanban Board):** Manage tasks with priorities, due dates/times, categories, repeat rules, and subtasks. Switch between a filterable List view and a drag-and-drop Kanban board (`To Do`, `In Progress`, `Done`).
- **Focus Mode:** Built-in focus timer (15 / 25 / 50 min presets) to concentrate on a single task.
- **Calendar:** Monthly, weekly, and daily calendar view displaying priority-coded tasks.
- **Reminders & Notification Center:** Tracks upcoming task and habit reminders with in-app toasts and optional browser notifications.

### Home, Health & Finance
- **Meal Planner + Smart Ingredients:** Plan Breakfast, Lunch, Dinner, and Snacks across the week. Includes an AI-assisted ingredient suggestion service (with anti-contradiction validation and a culinary fallback engine) and one-click ingredient export to your grocery list.
- **Grocery List & Budget:** Weekly and monthly shopping lists with real-time Supabase syncing and a weekly grocery budget comparison card.
- **Expenses & Income:** Track spending and income across categories with weekly trend charts and a receipt upload flow *(OCR extraction service is prepared for a future live Vision AI connection)*.
- **Habits & Consistency Heatmap:** Track daily or custom-day habits with streaks, pause/resume support, and an 84-day consistency heatmap.
- **Notes & Brain Dump:** Capture rich notes with file/image attachments, or write unorganized thoughts in **Brain Dump** to convert them into tasks and grocery items.

### Experience & Accessibility
- **Demo Mode:** One-click demo session pre-loaded with sample data across modules.
- **Installable PWA:** Configured with `vite-plugin-pwa` for mobile and desktop installation.
- **Responsive & Themeable:** Adaptive desktop sidebar + mobile bottom navigation, with Light and Dark mode support.

---

## Meet Sam (Smart Action Manager)

<div align="left">
  <img src="./public/sam-avatar.png" alt="Sam Avatar" width="56" height="56" />
</div>

**Sam** is Minddo’s conversational assistant, accessible from the dedicated **Sam** page (`/sam`) or the floating Sam button anywhere in the app.

### What Sam Can Do
- **Read your live Minddo context:** Ask *"What do I need to do today?"*, *"What about tomorrow?"*, or *"What's for dinner on Friday?"* (tracks conversation date context for natural follow-ups).
- **Create, update, and manage items:** Request actions like *"Add milk to my grocery list"*, *"Remind me to call the dentist tomorrow at 10 AM"*, or *"Plan pasta for tonight's dinner."*
- **Voice input:** Supports speech-to-text via the browser's Web Speech API so you can speak naturally and edit before sending.
- **Safe confirmation flow:** Read-only queries never modify data. Write/delete actions generate structured confirmation cards so you review and approve before saving to Minddo, with duplicate-task and meal-slot replacement checks.
- **Controlled server-side architecture & fallback:** Sam communicates through a serverless backend endpoint (`/api/sam` → OpenAI `gpt-4o-mini`) rather than giving the AI direct database access. If the API key or server is unavailable, Minddo falls back to a built-in local rule-based command parser.

---

## Architecture

Minddo follows a **client-first, modular architecture** with a **controlled server-side AI boundary** and automatic local fallbacks:

```text
                    +---------------------------------------------------+
                    |              Minddo Frontend (React 19)           |
                    |   Dashboard • Tasks • Calendar • Habits • Meals   |
                    |   Grocery • Expenses • Notes • Brain Dump • Sam   |
                    +-------------------------+-------------------------+
                                              |
                   +--------------------------+--------------------------+
                   |                                                     |
                   v                                                     v
+-------------------------------------+               +-------------------------------------+
|        Redux Toolkit Store          |               |   Sam Assistant (samService.js)     |
|  (7 Domain Slices: tasks, notes,    |<-- Confirm ---|   Text + Voice Input + Action Cards |
|   grocery, habits, meals,           |    Action     +------------------+------------------+
|   expenses, profile)                |                                  |
+------------------+------------------+                 +----------------+----------------+
                   |                                    |                                 |
     +-------------+-------------+                      | POST /api/sam                   | Fallback (if offline
     |                           |                      v                                 | or key missing)
     v                           v            +-------------------+                       v
+-------------------+   +-------------------+ |  Serverless API   |             +-------------------+
|     Supabase      |   |   localStorage    | |  (/api/sam ->     |             |   Local Parser    |
| Auth, PostgreSQL, |   |  Browser Fallback | |   samBackend.js)  |             | (commandParser    |
| RLS & Realtime    |   | (if unconfigured) | +---------+---------+             |  Service.js)      |
+-------------------+   +-------------------+           |                       +-------------------+
                                                        v
                                              +-------------------+
                                              |    OpenAI API     |
                                              |   (gpt-4o-mini)   |
                                              +-------------------+
```

### How the Layers Work Together
1. **Shared State Layer (`Redux Toolkit`):** All 7 feature modules (`tasks`, `notes`, `grocery`, `habits`, `meals`, `expenses`, `profile`) share a central store so updates in one module (like adding meal ingredients to groceries or confirming a Sam action) reflect immediately across the app.
2. **Data & Security Layer (`Supabase + RLS` with `localStorage` Fallback):** User data is stored in Supabase PostgreSQL tables protected by **Row Level Security (RLS)** so each authenticated user can only access their own records. If Supabase credentials are not configured, slices gracefully fall back to browser `localStorage`.
3. **Controlled AI Boundary (`/api/sam`):** Sam never receives direct database credentials or write access. Instead, `api/sam.js` (or Vite's local dev middleware in `vite.config.js`) calls `server/samBackend.js` using a server-side `OPENAI_API_KEY`, analyzes intent against a compact context snapshot, and returns structured responses. Read-only queries answer immediately; mutations require user confirmation in the UI before dispatching Redux actions.
4. **Resilient Fallbacks:** If `/api/sam` is unreachable or `OPENAI_API_KEY` is missing, `samService.js` switches to `commandParserService.js` locally. Meal ingredient suggestions (`aiIngredientService.js`) similarly pair AI suggestions with protein-contradiction validation and a built-in culinary fallback engine.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite 7, React Router 7 |
| **Styling & UI** | Tailwind CSS 4, Lucide React |
| **State Management** | Redux Toolkit, React Redux |
| **Interactions & Charts** | `@dnd-kit` (drag-and-drop), `react-big-calendar`, `recharts`, `date-fns` |
| **Backend & Security** | Supabase (Auth, PostgreSQL, Realtime, Row Level Security) |
| **AI & Serverless** | Vercel Serverless Function (`/api/sam`), OpenAI API (`gpt-4o-mini`), Web Speech API |
| **PWA** | `vite-plugin-pwa` |

---

## Project Structure

```text
Minddo/
├── api/
│   └── sam.js                  # Vercel serverless endpoint for Sam (/api/sam)
├── server/
│   └── samBackend.js           # Server-side Sam intent, date context & OpenAI handler
├── public/                     # Static icons and avatars
├── src/
│   ├── components/             # Shared UI (Layout, Sidebar, TaskBoard, GroceryList, UniversalCommandCenter, etc.)
│   ├── demo/                   # Demo session loader and helpers
│   ├── hooks/                  # Custom hooks (useVoiceInput)
│   ├── pages/                  # Route pages (Dashboard, Tasks, Habits, Calendar, Meals, Grocery, Expenses, Notes, BrainDump, Sam, Settings, Profile)
│   ├── redux/                  # Redux store & slices (tasks, notes, grocery, habits, meals, expenses, profile)
│   ├── reminders/              # ReminderCenter notification scheduler
│   ├── services/               # Sam orchestrator, chat persistence, local command parser, AI ingredient & receipt services
│   ├── utils/                  # Date helpers, brain dump parser, grocery helpers, notifications, subtasks
│   ├── App.jsx                 # App routes, splash initialization & auth boundary
│   ├── AuthContext.jsx         # Authentication state provider
│   └── supabase.js             # Supabase client & session helpers
├── supabase_schema.sql         # PostgreSQL tables, triggers & Row Level Security policies
├── vercel.json                 # Vercel SPA + /api rewrite rules
└── vite.config.js              # Vite + Tailwind + PWA + local /api/sam dev middleware
```

---

## Getting Started

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd Minddo
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Create a `.env` file in the project root (see [Environment Variables](#environment-variables) below).

### 4. Run locally
```bash
npm run dev
```

### Other Scripts
```bash
npm run build   # Build production bundle
npm run preview # Preview production build locally
npm run lint    # Run ESLint
```

---

## Environment Variables

Create a `.env` file in the root directory. Minddo gracefully falls back to local browser storage and its local command parser if cloud/AI keys are omitted, though full cloud sync and OpenAI-powered Sam features require these variables:

```env
# Supabase (Cloud Auth, Database & Realtime)
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Server-side AI Key for Sam (/api/sam and local Vite dev middleware)
OPENAI_API_KEY=your_openai_api_key

# Optional: Gemini API Key for Meal Ingredient AI suggestions
VITE_GEMINI_API_KEY=your_gemini_api_key

# Optional: Demo Mode account credentials
VITE_DEMO_EMAIL=your_demo_email
VITE_DEMO_PASSWORD=your_demo_password
```

> **Security Note:** `OPENAI_API_KEY` is read server-side (`api/sam.js` and Vite's dev middleware) and should **never** be exposed with a `VITE_` prefix.

---

## Database Setup (Supabase)

1. Create a new project in [Supabase](https://supabase.com/).
2. Open the **SQL Editor** in your Supabase dashboard.
3. Copy and run the full script from [`supabase_schema.sql`](./supabase_schema.sql).
   - Creates tables: `profiles`, `tasks`, `task_subtasks`, `notes`, `grocery`, `habits`, `habit_completions`, `meals`, `expenses`, and `sam_messages`.
   - Sets up the `handle_new_user` signup trigger to auto-create user profiles.
   - Enables **Row Level Security (RLS)** on every table so users can only read and modify their own rows.
   - Enables Supabase Realtime on the `grocery` table.

---

## Deployment

Minddo is configured for **Vercel** out of the box via [`vercel.json`](./vercel.json), which routes `/api/*` requests to serverless functions and serves the React SPA for all other paths.

1. Push your repository to GitHub.
2. Import the project into Vercel.
3. Add your environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `OPENAI_API_KEY`, and any optional keys) in Vercel Project Settings.
4. Deploy.

---

## Current Status & Roadmap

- **Live today:** Authentication & Demo Mode, Dashboard & Weekly Reset, Tasks (List, Kanban Board & Focus Mode), Calendar, Habits & Consistency Heatmap, Meal Planner with smart ingredient suggestions, Grocery List & Weekly Budget, Expenses & Income tracking, Notes & Brain Dump, Reminders & Notification Center, Light/Dark Mode, PWA install support, and Sam (text/voice chat, OpenAI + local fallback, persistent history, and confirmation cards).
- **Prepared / Planned:**
  - Connect the Expenses receipt upload (`src/services/receiptParserService.js`) to a live Vision AI / OCR provider.
  - Multi-user household/family sharing for grocery lists and meal plans.
