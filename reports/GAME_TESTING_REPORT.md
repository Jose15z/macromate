# Game testing

- **Rules** (`backend/tests/test_game.py`): rewards, caps, ledger, retries, evolution, unlocks, time zones, reset.
- **Behaviour** (`frontend/tests/scene.test.js`): an hour of simulated time by day and by night with five helpers; nobody leaves the walkable area; they mostly sleep at night.
- **Content**: every creature, ingredient, recipe, decoration and habitat has its own drawing and both languages.
- **In the browser**: onboarding, skipping it, petting and its limit, starting over without touching the diary, opening each minigame.
- **Fairness**: a 900 kcal food never earns more than a 10 kcal one; tested end to end.

**Driven once in a real browser by a script, not kept as automated tests**: a visit, cooking, a level-up, a purchase, an evolution, claiming a quest, and full rounds of Berry Catch and Garden Match.

Not played to the end: Camp Cooking. Seen but not completed: placing a decoration, travelling. No real players have tried it.
