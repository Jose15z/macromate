# Working on Macro Garden

React 19 + Vite app in `frontend/`, FastAPI in `backend/`, SQLite locally and PostgreSQL in production.

The product name is Macro Garden. `macromate` remains only in technical names (repository, database file, export format tag, web address).

## Commands
- API: `cd backend && .venv/bin/uvicorn main:app --reload`
- App: `cd frontend && npm run dev`
- Checks: `ruff check .` and `pytest -q` in `backend/`; `npm run lint`, `npm test`, `npm run build`, `npm run e2e` in `frontend/`. Use `PW_CHANNEL=chrome` to drive an installed Chrome.
- Same backend tests on PostgreSQL: `TEST_DATABASE_URL=postgresql://... pytest -q`

## Rules
- A push to `main` deploys to production (Vercel and Render).
- A missing nutrient is `null`, never `0`. Say so in the interface.
- Rewards never depend on calories, macros, goals, weight or water volume. Creatures never get sick, sad or leave. All tunable numbers are in `backend/game/rules.py`.
- Content (creatures, recipes, quests...) is JSON in `backend/game/content/`; drawings live in `frontend/src/game/art/`. `frontend/tests/content.test.jsx` fails if one lacks the other.
- Every string exists in English and Spanish, with the same placeholders.
- Only original or licensed art. No names, logos, sounds or art from other games.
- Tests never call paid AI and never touch `backend/macromate.db`.

Read next: `DECISIONS.md`, `design/`, `reports/KNOWN_LIMITATIONS.md`.
