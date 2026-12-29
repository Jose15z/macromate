# Implementation plan

Order followed, and where each part lives.

1. Baseline and audit: `benchmarks/results_baseline.json`, `docs/screenshots/before/`
2. Nutrition accuracy: `backend/nutrition/`, `benchmarks/`
3. Game engine and content: `backend/game/`, `backend/routers/game.py`
4. Art and living scene: `frontend/src/game/art/`, `frontend/src/game/scene/`
5. Game pages and minigames: `frontend/src/game/pages/`, `frontend/src/game/minigames/`
6. Theme and navigation: `frontend/src/styles/`, `frontend/src/components/AppShell.jsx`
7. Nutrition screens: photo, product, diary, report, settings
8. Tests: `backend/tests/`, `frontend/tests/`, `frontend/e2e/`
9. Security, load, speed and CI: `reports/`, `.github/workflows/ci.yml`

Next steps are in `TASKS.md`.
