# Creature bible

20 forms in 9 families. All are original drawings made in code for this project.

| Family | Forms | Idea |
| --- | --- | --- |
| Gentle | Chiguilo | Enormous sleepy capybara, the camp's anchor |
| Botanic | Mosslet, Bramblo, Grovemoss | Hedgehog with moss instead of spines |
| Ember | Toastle, Cindertuft, Hearthorn | Small striped creature with a hearth flame |
| Tide | Plipkin, Rippletot, Lagooma | Round otter of the shallows |
| Spark | Zizzbit, Voltuft | Static-charged fluff |
| Shift | Morfli, Solmorf, Lunamorf | Changes with the sun or the moon |
| Melody | Humbelle, Carillune | Bell-shaped singing bird |
| Dusk | Murmoth | Velvet moth with keyhole wings |
| Ancestral | Fraylo, Kunturi | Frailejón and Andean condor |

Every form also has an aurora palette (odds 1 in 25, published in the app).

**To add one**: a JSON file in `backend/game/content/creatures/`, an entry in `frontend/src/game/art/registry.js`, and a drawing that uses the shared part classes (`c-body`, `c-head`, `c-ear-l`, `c-arm-l`...), which is what the animations move.

Names have not had a trademark search.
