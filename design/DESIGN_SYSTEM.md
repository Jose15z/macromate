# Design system

Tokens live in `frontend/src/styles/tokens.css`; pages must not invent colours.

- **Themes**: `light` (storybook) and `dark` (night), through `data-theme`.
- **Type**: Fredoka for titles (`--font-title`), Nunito for text. Both self-hosted, SIL OFL 1.1.
- **Data colours**: protein blue, carbs orange, fat rose, water blue. Same meaning on every screen.
- **Soft fills**: `--c-mint`, `--c-yellow`, `--c-coral`, `--c-lavender`, `--c-sky`, `--c-peach`, `--c-cream`.
- **Buttons**: thick lower edge that compresses when pressed. One primary per view.
- **Targets**: at least 44 px on touch.
- **Navigation**: five illustrated tabs on phones, sidebar on desktop.
- **States**: loading, empty, error and incomplete are all designed. "No data" is never drawn as zero.

`docs/DESIGN.md` keeps the earlier research and rules for forms, dialogs and charts that still apply; where colours differ, the tokens win.
