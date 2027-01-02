# 🥗 MacroMate

**A personal nutrition tracker** — log everything you eat by scanning a barcode, snapping a photo, or typing it in, and watch your daily calories and macros fill up against your goals.

**Live app:** [mcrmt.vercel.app](https://mcrmt.vercel.app)

![The camp](docs/screenshots/after/home-desktop.png)

A cozy camp of original creatures lives next to a serious food diary. The camp is optional: switch it off in Settings and MacroMate is a plain tracker.

## Features

- **Camp**: 22 creature forms, 4 habitats, day and night, weather, friendship, evolution, cooking, decorating and 3 minigames. Rewards never depend on how much you eat.
- **Honest numbers**: missing label values are shown as missing, photo estimates carry a range and a source, and days without entries are not counted as zero.
- **Daily diary** — foods organized into Breakfast / Lunch / Dinner / Snacks, with per-food, per-meal and per-day macro totals, a calorie ring, and progress bars against your personal targets. Browse any past day, or copy yesterday's meals in one tap.
- **Progress view** — daily-calorie chart with your goal line, logging streak, 7/30-day averages, and a body-weight log with its own trend chart.
- **Barcode scanning & text search** — scan a product barcode or search by name; nutrition comes from [OpenFoodFacts](https://world.openfoodfacts.org) (2.9M+ products), including fiber, sugar and sodium when available.
- **AI photo recognition** — photograph a meal and Gemini identifies the foods, estimates portion sizes, and fills in the macros. Everything is editable before anything is saved, and the feature degrades gracefully when no API key is configured.
- **AI meal ideas** — "What should I eat?" suggests dishes that fit the macros you have left today.
- **Colombian food**: 124 dishes and everyday foods, searchable in Spanish or English, with portions such as a cup, a bowl or a slice. Dishes come from typical recipes and say so.
- **Manual foods & recipes** — create reusable foods (per serving or per 100 g), and group foods into recipes you log in one tap with a portion multiplier.
- **Accounts & goals** — registration/login with hashed passwords and revocable tokens; password reset by email, change-password, CSV and JSON export, and account deletion. A Mifflin-St Jeor calculator suggests calorie/macro targets.
- **Bilingual, installable, mobile-first** — English/Spanish (auto-detected, switchable), installable as a PWA on iOS/Android, light + dark themes.

## Architecture

```mermaid
flowchart LR
    subgraph client [Browser / Phone]
        FE[React + Vite SPA]
    end
    subgraph api [FastAPI backend]
        BE[REST API]
        REC[Recognition provider<br/>Gemini / Claude / disabled]
    end
    FE -->|"JSON + Bearer token"| BE
    BE --> DB[(PostgreSQL<br/>or SQLite locally)]
    BE -->|barcode lookup| OFF[OpenFoodFacts]
    REC -->|photo analysis| GEM[Gemini API]
```

| Layer | Tech | Hosted on |
|---|---|---|
| Frontend | React 19, Vite, react-router, `@zxing/browser` (barcode) | Vercel |
| Backend | FastAPI (Python), stdlib auth (PBKDF2 + opaque tokens) | Render |
| Database | PostgreSQL in production, SQLite for local dev — selected by `DATABASE_URL` | Neon |
| Food data | OpenFoodFacts API | — |
| Photo AI | Google Gemini (free tier), pluggable — Claude supported too | — |

Design details worth knowing:

- **Nutrition is stored once per food** (normalized to per-100 g + optional serving size). Diary entries store only `food_id + date + meal + grams`; macros are computed at read time, so nothing is duplicated.
- **The recognition provider is pluggable.** `GEMINI_API_KEY` → Gemini, else `ANTHROPIC_API_KEY` → Claude, else a friendly "not configured" response. The Gemini provider auto-discovers which models your key can use and cascades to the next-best model when one is overloaded, rate-limited, or retired.
- **Photos are downscaled client-side** (≤1600 px JPEG) before upload — fast on mobile data and cheap to analyze.

## Running locally

Prerequisites: Python 3.12+, Node 20+.

**Backend** (port 8000):

```bash
cd backend
python -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn main:app --reload --port 8000
```

**Backend tests** (offline — Gemini/Claude are stubbed, a temp SQLite DB is used):

```bash
cd backend
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/python -m pytest tests -v
```

Set `LIVE_GEMINI_API_KEY` to also run a live photo-recognition check against the real Gemini API.

**Frontend checks**: `npm run lint`, `npm test`, `npm run e2e` (starts its own API and app on a throwaway database).

**Frontend** (port 5173):

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173, create an account, and start logging. With no `DATABASE_URL` set, the backend uses a local SQLite file (`backend/macromate.db`) — zero setup.

> Camera features (barcode scanner, meal photos) require a secure context: `localhost` works, plain HTTP over a LAN does not.

## Configuration

All optional — the app runs without any of them.

| Variable | Where | Purpose |
|---|---|---|
| `DATABASE_URL` | backend | PostgreSQL connection string. When set, the backend uses Postgres (tables auto-create on startup); when absent, SQLite. |
| `GEMINI_API_KEY` | backend | Enables AI photo recognition via Google Gemini ([free key](https://aistudio.google.com/apikey)). |
| `GEMINI_MODEL` | backend | Pin a specific Gemini model; by default the best available flash model is auto-discovered. |
| `ANTHROPIC_API_KEY` | backend | Alternative photo-recognition provider (Claude). Gemini wins if both are set. |
| `RESEND_API_KEY` | backend | Enables password-reset emails via [Resend](https://resend.com). `MAIL_FROM` overrides the sender. |
| `AI_PHOTOS_PER_DAY` · `AI_IDEAS_PER_DAY` | backend | Paid AI calls per person per UTC day (10 each). |
| `AI_TOTAL_PER_DAY` | backend | Paid AI calls per day for everyone together (200). `0` switches paid AI off. |
| `ALERT_EMAIL` | backend | Where error alerts go. Needs `RESEND_API_KEY`. Without it, errors are only recorded. |
| `ADMIN_USER_ID` | backend | Account number (shown in Settings → Account) that may open `/insights`. |
| `FRONTEND_URL` | backend | Base URL used in password-reset links. Defaults to the production frontend. |
| `VITE_API_BASE` | frontend (build time) | Backend URL for the deployed frontend. Defaults to `http://localhost:8000`. |

## API overview

All routes are under `/api`; everything except auth requires `Authorization: Bearer <token>`.

| Method & path | Purpose |
|---|---|
| `POST /auth/register` · `/auth/login` · `/auth/logout` | Account lifecycle; returns a bearer token |
| `GET /me` · `PUT /me` | Profile and daily macro goals |
| `GET /product/{barcode}` | OpenFoodFacts lookup, normalized to per-100 g |
| `POST /foods` · `GET /foods?list=recent\|saved\|frequent\|scanned&search=` · `PUT /foods/{id}` · `DELETE /foods/{id}` | Reusable food library |
| `GET /foods/local?q=&lang=` | Colombian dishes and everyday foods |
| `POST /diary/entries` · `PATCH /diary/entries/{id}` · `DELETE /diary/entries/{id}` | Log, edit, move, and remove diary entries |
| `GET /diary/{date}` | Full day: per-meal breakdown, totals, remaining vs goals |
| `GET /diary/summary?start=&end=` | Daily totals across a date range |
| `GET /ai/usage` | Photos left today |
| `GET /insights` | Service totals, for the owner only |
| `POST /client-errors` | A broken screen reports its error type and page |
| `POST /recognize` | Analyze an uploaded meal photo (multipart image) |

## Deployment

Pushes to `main` auto-deploy both halves:

- **Vercel** builds the frontend (`frontend/` root, `VITE_API_BASE` env var, SPA rewrites in `frontend/vercel.json`).
- **Render** runs the backend (`uvicorn main:app`, with `DATABASE_URL` + `GEMINI_API_KEY` in the environment).

The database lives on Neon's free tier, so data persists across deploys and restarts.

## More documents

`FINAL_REPORT.md` (Spanish), `DECISIONS.md`, `TASKS.md`, [design/](design/), [reports/](reports/), [benchmarks/](benchmarks/README.md).
