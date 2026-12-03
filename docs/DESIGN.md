# MacroMate design system

This document records the research behind MacroMate's interface, the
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
| `--fat` (violet) | `#7444E8` | `#A98BFF` | Fat |
| `--water` (cyan) | `#03779F` | `#33C2F0` | Hydration |
| `--gold` (yellow) | `#946500` | `#FFC53D` | Streaks and milestones only |
| `--warning` | `#B45309` | `#FBBF24` | Over a target |
| `--danger` | `#D92D20` | `#FF6B5E` | Errors and destructive actions |

Rules:

- Green is the only "brand" colour. Primary buttons are **black** in light
  mode and **white** in dark mode; green marks progress, not chrome.
- Macro colours appear only next to their macro's name or value.
- Never place two accent colours side by side without a label.
- Every text and accent token meets WCAG AA (≥ 4.5:1) on `--surface` in its
  theme (checked: light accents 4.8–5.6:1 on white, dark accents 5.8–11.6:1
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
- **Motion:** 150 ms for hover/press, 220 ms for sheets and dialogs, 600 ms for
  ring and bar fills on data change. All motion is disabled under
  `prefers-reduced-motion`.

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
