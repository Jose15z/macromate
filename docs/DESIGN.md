# Macro Garden design system

> The colours and overall look below were replaced by the camp redesign. See [design/DESIGN_SYSTEM.md](../design/DESIGN_SYSTEM.md). Rules for forms, dialogs, charts and touch still apply.

This document records the research behind Macro Garden's interface, the
decisions it led to, and the tokens every screen is built from. Change the
tokens here first and in `frontend/src/styles/tokens.css` second, never in
page styles.

## 1. Research

Reference products reviewed (from their current public apps and marketing
sites): MyFitnessPal, Cronometer, MacroFactor, Lifesum, Whoop, Apple
Fitness/Health and Garmin Connect.

| Product | What it does well | What we avoid |
| --- | --- | --- |
| MyFitnessPal | "Calories remaining = goal − food" equation on the home screen; one big blue Add button; meal-by-meal diary | Ad-dense home, many competing promos |
| Cronometer | Per-nutrient target bars with exact numbers; strong data credibility | Dense tables, small type, many colours at once |
| MacroFactor | Monochrome UI where colour only marks data; large numerals; calm, confident charts | Steep learning curve for new users |
| Lifesum | Friendly onboarding, warm empty states, simple meal cards | Heavy illustration and pastel washes |
| Whoop | True-black dark mode, one accent per metric, generous numerals | Jargon-heavy metrics without explanation |
| Apple Fitness / Health | Rings as a single at-a-glance progress metaphor; each metric owns one colour everywhere; system light/dark | Bright saturated colours on black can vibrate |
| Garmin Connect | Customisable dashboard of compact stat cards; sidebar on web | Visual inconsistency across widgets |

### Patterns adopted

1. **Monochrome surfaces, colour only for data.** Backgrounds, text and
   controls are black/white/grey. Colour appears on rings, bars, charts and
   status, never as decoration (MacroFactor, Whoop).
2. **One colour per meaning, everywhere.** Protein is always the same blue on
   the dashboard, diary, charts and portion sheet (Apple Health).
3. **The calorie equation up front.** Target, eaten and remaining are always
   shown together, in that order, with the remaining number largest
   (MyFitnessPal).
4. **Exact numbers beside every visual.** A ring or bar is never shown without
   its value and unit (Cronometer).
5. **Logging is the primary action.** A persistent Add button: centre of the
   mobile tab bar, top of the desktop sidebar (MyFitnessPal, Lifesum).
6. **Explain metrics in place.** Info tips next to anything a newcomer might
   not know (Whoop's weakness, fixed).
7. **Desktop is a workspace, mobile is a tracker.** Sidebar plus a grid on
   desktop; a single column, a tab bar and bottom sheets on mobile (Garmin web
   vs. MyFitnessPal app).

## 2. Colour

Two themes: **light** (white) and **dark** (black). The user picks Light,
Dark or System in the sidebar, the mobile header or Settings. The choice is
stored per device.

### Neutrals

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | `#F6F7F8` | `#000000` | App background behind content |
| `--bg-raised` | `#FFFFFF` | `#0D0E10` | Sidebar, tab bar, header |
| `--surface` | `#FFFFFF` | `#141517` | Cards |
| `--surface-2` | `#F1F2F4` | `#1C1D20` | Inset areas, tracks, hovers |
| `--text` | `#0B0C0E` | `#F5F6F7` | Primary text |
| `--text-2` | `#5B6068` | `#A1A6AE` | Secondary text |
| `--text-3` | `#71767E` | `#82878F` | Hints, placeholders, axis labels |
| `--border` | `#E6E8EB` | `#232428` | Card outlines, dividers |
| `--border-strong` | `#D3D6DA` | `#33353A` | Inputs, emphasised dividers |

### Accent palette: one job per hue

| Token | Light | Dark | Meaning |
| --- | --- | --- | --- |
| `--accent` (green) | `#077A4E` | `#2BD483` | Nutrition progress, calories ring, primary actions, success |
| `--protein` (blue) | `#2F5FE6` | `#5B8CFF` | Protein |
| `--carbs` (orange) | `#B95500` | `#FF9640` | Carbohydrates (energy) |
| `--fat` (rose) | `#C2255C` | `#F472B6` | Fat |
| `--water` (cyan) | `#03779F` | `#33C2F0` | Hydration |
| `--gold` (yellow) | `#946500` | `#FFC53D` | Streaks and milestones only |
| `--warning` | `#B45309` | `#FBBF24` | Over a target |
| `--danger` | `#D92D20` | `#FF6B5E` | Errors and destructive actions |

Rules:

- Green is the only "brand" colour. Primary buttons are **black** in light
  mode and **white** in dark mode; green marks progress, not chrome.
- Macro colours appear only next to their macro's name or value.
- Never place two accent colours side by side without a label.
- No violet or lavender anywhere in the product's own design (taste-skill
  rule): it reads as generic AI styling. Fat is rose, pinker than the error
  red so the two are never confused.
- Every text and accent token meets WCAG AA (≥ 4.5:1) on `--surface` in its
  theme (checked: light accents 4.8–5.7:1 on white, dark accents 5.8–11.6:1
  on `#141517`; primary buttons 19.5:1).

## 3. Typography

One family, **Geist** (Vercel's open-source grotesque): neutral, very legible
at small sizes, with tabular figures for numbers that update.

| Token | Size / line height | Weight | Use |
| --- | --- | --- | --- |
| `--fs-display` | 44 / 48 | 700 | The calories-remaining number |
| `--fs-h1` | 28 / 34 | 700 | Page titles |
| `--fs-h2` | 20 / 26 | 650 | Card titles |
| `--fs-h3` | 16 / 22 | 600 | Section titles, meal names |
| `--fs-body` | 15 / 22 | 400 | Body |
| `--fs-sm` | 13 / 18 | 500 | Secondary text, labels |
| `--fs-xs` | 12 / 16 | 500 | Chart axes, badges |

Numbers use `font-variant-numeric: tabular-nums`. Labels use sentence case,
never all caps.

## 4. Space, shape and depth

- **Spacing** (4 px base): 4, 8, 12, 16, 20, 24, 32, 40, 48.
- **Radius:** 6 (chips, badges), 10 (buttons, inputs), 14 (cards), 20 (bottom
  sheets), full (avatars, pills). Hierarchy, not one radius everywhere.
- **Depth:** light mode uses a 1 px border and a faint shadow on cards; dark
  mode uses borders and surface steps only (shadows are invisible on black).
  Only menus, dialogs and sheets get a real shadow.
- **Motion** (after Emil Kowalski's design-engineering rules):
  - Curves: `--ease-out` `cubic-bezier(0.23, 1, 0.32, 1)` for anything
    entering or responding, `--ease-in-out` `(0.77, 0, 0.175, 1)` for
    on-screen morphs (rings, meters, sidebar), `--ease-drawer`
    `(0.32, 0.72, 0, 1)` for bottom sheets, plain `ease` for colour changes.
    Never `ease-in`, never `transition: all`.
  - Press: every pressable scales to 0.97 (icons 0.94) in 160 ms.
  - Hover movement (a 2 px lift on linked cards) only under
    `(hover: hover) and (pointer: fine)`.
  - Dialogs enter in 240 ms and leave in 200 ms; sheets enter with the
    drawer curve in 420 ms; toasts transition in over 400 ms `ease` from
    below and leave in 200 ms. Exits are always faster than entrances.
  - Tooltips wait 400 ms on the first hover, then open instantly with no
    animation while the pointer moves between them.
  - Data fills (rings, meters) morph over 600 ms. Nothing animates on
    scroll, and nothing frequent (navigation, list rows) gets an entrance.
  - Reduced motion removes movement but keeps short fades and colour
    changes.
- **Touch targets:** on touch screens every control is at least 44 px tall
  with 8 px between neighbours.

## 5. Layout and navigation

| Width | Navigation | Content |
| --- | --- | --- |
| ≥ 1024 px | Persistent left sidebar (240 px, collapsible to 72 px) | 12-column grid, max 1200 px |
| 768–1023 px | Sidebar collapsed to icons | 2-column grid |
| < 768 px | Top bar plus bottom tab bar with a centre Add button | Single column |

Sections: Dashboard, Food diary, Nutrition, Food search (add food), Progress,
Settings, plus the profile at the foot of the sidebar. Mobile tabs: Home,
Diary, **Add**, Progress, Profile.

## 6. Components

Buttons (primary, secondary, ghost, danger; sm/md/lg), inputs, segmented
control, chips, cards, page header, progress ring, macro bar, stat, info tip,
modal (bottom sheet on mobile), confirm dialog, toast, empty state, skeleton,
bar/line/donut charts. All live in `frontend/src/components/ui/` and
`frontend/src/styles/components.css`.

## 7. Interaction rules

- **Undo over confirm.** Actions that are easy to reverse (removing a
  logged food) happen at once and offer Undo in a toast for 6 seconds.
  Confirmation dialogs are only for what cannot be undone: deleting the
  account, a library food or a recipe.
- **Optimistic updates.** A removed row leaves immediately and totals
  update before the server answers; a failure restores the server state
  and shows an error toast.
- **Show where things land.** After logging food the diary opens at that
  meal and the new entries glow briefly.
- **Theme changes cross-fade** (240 ms, View Transitions) instead of
  jumping between white and black.
- **System settings are respected:** reduced motion (no movement, fades
  kept), increased contrast (darker secondary text and borders), reduced
  transparency (solid bars instead of frosted ones).
- **Onboarding finishes for good.** Completed steps stay done; once all
  three are done the checklist says so and disappears permanently.
