# AutonoTask — Smart To-Do List & User Autonomy Prototype

A functional web prototype built for the **Developing Smart To-Do List Prototype and User Autonomy** Performance Innovative Task. It demonstrates how a single task-management system dynamically adapts its interface, sorting logic, smart recommendations, and progress reporting for **two distinct user models** while strictly preserving **user autonomy**.

## Key Features

### 1. Essential Task Management (CRUD & Progress Monitoring)
- **Add, Edit, Delete, and Mark Tasks Completed / Reopen** tasks with full persistence (`localStorage`).
- **Filter by Status**: Switch cleanly between `All`, `Pending`, and `Completed` tasks.
- **Summary Report**: Provides a **Daily Overview** (completed today, focus minutes, overall completion rate, pending count), category breakdown, and a **Copy Report (Markdown)** export.

### 2. Two Distinct User Models (Behavioral Adaptation)
Switching between user types changes **how the system behaves**, not merely its title or colors:

| Dimension | Structured Planner (*Alex*) | Adaptive Explorer (*Sam*) |
|---|---|---|
| **Core Workflow** | Deadline-first Priority Queue & Capacity Monitor | Interactive "Right Now" Time & Energy Flow Matcher |
| **Sorting Logic** | Due Date → Urgency/Importance → Priority | Real-time fit against Available Time, Energy & Time of Day |
| **AI Recommendations** | Priority elevation, overload deferral when daily capacity is exceeded, advance deadline reminders | Context-aware task matching, gentle 15m starter breakdown for drifting/recurring tasks, quick-win momentum |
| **Summary Report Deep Dive** | 7-Day Productivity Pattern bar chart, peak window, upcoming unfinished deadlines | Momentum quick wins, drifting/recurring unfinished tasks needing attention, open category backlog |

### 3. Strict User Autonomy & Mixed-Initiative Controls
- **Advisory Only — Zero Auto-Imposition**: AI suggestions never modify tasks automatically.
- **Accept / Modify / Reject**: Every recommendation card lets the user **Accept**, **Modify** (customize priority, due date/time, duration, energy, or title before applying), or **Reject** (dismiss with an optional reason).
- **AI Assistance Modes**: Switch anytime between `Active`, `On-Demand Only`, and `Paused` (100% manual mode).
- **Autonomy & Decision Audit Log**: Live log and scorecard tracking `accepted`, `modified`, `rejected`, and `manual` user actions.

## Project Documentation
- [User Modeling Documentation](docs/USER_MODELING.md) — Detailed analysis of both user types and justification of selected optional features.
- [User Testing & Autonomy Evaluation](docs/USER_TESTING_AND_AUTONOMY.md) — Verification observations, screenshot evidence, and structured field-testing protocol.
- [Group Reflection Paper](docs/REFLECTION_PAPER.md) — Answers to all five reflection guide questions grounded in prototype behavior and testing.

## Full-Stack Architecture & Free Vercel Hosting
- **Frontend**: React 19 + Vite (`src/`)
- **Backend API**: Express 5 REST API (`server/app.js`, Vercel serverless entry at `api/index.js`)
- **Free Storage Adapters** (`server/storage.js`):
  - Automatically uses **Neon Postgres** (`DATABASE_URL`) or **Upstash Redis** (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`) when provisioned on Vercel Marketplace (free tiers).
  - Automatically falls back to in-memory workspace storage paired with browser `localStorage` cache when no database env vars are configured.

## Running Locally

### Prerequisites
- Node.js 18+ and npm

### Install & Run Full Stack
```bash
npm install
npm run build
npm start
```
Then open `http://localhost:3001` (serves both the `/api/*` backend and built frontend).

For hot-reload development, run the API server and Vite dev server in two terminals:
```bash
npm run dev:api
npm run dev
```

### Run Automated Tests
```bash
npm test
```
