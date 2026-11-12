# Design System

Rules for how the app looks. New screens and changes follow these rules so the app stays consistent.
Mockup and design board: https://claude.ai/artifact/EYjpcS2sCw2zn9vWpwVtMv

## Tokens

All values live in code, use them instead of hand picked numbers:

- Colors: `src/theme/colors.ts`, always read through `useThemeColors()`. Never hardcode hex colors in screens, except module identity colors (MoreScreen) and transit line colors.
- Spacing, radius, typography: `src/theme/tokens.ts`.

### Colors

| Token | Use |
| --- | --- |
| `background` | Screen background |
| `card` | Cards, list groups, header buttons |
| `input` | Inputs, inner tiles, inactive chips inside a card |
| `border` | 1px card borders, dividers |
| `text` / `textSoft` / `muted` | Primary text, secondary text, meta info |
| `primary` / `accent` | Fills (buttons, FAB, switches). Comes from the accent color in Einstellungen |
| `accentSoft` / `accentText` | Soft accent background and accent text/icons (lighter in dark mode) |
| `success`, `warning`, `danger` + `*Soft` + `*Text` | Status. Fill color, soft background, readable text color |

Lane colors: Haupt = accent, Side = warning, Uni/Work = success (`components/todos/lanes.ts`).

### Typography

Only these six steps. 700 is the heaviest weight, never 800 or 900.

| Token | Size / weight | Use |
| --- | --- | --- |
| `display` | 28 / 700 | Large title on tab start screens |
| `title` | 20 / 700 | Title on sub screens and bottom sheets |
| `section` | 17 / 700 | Card and section headings |
| `body` | 15 / 500 | Row titles, default text |
| `meta` | 13 / 500 | Subtitles, meta info |
| `overline` | 12 / 600 uppercase | Labels above groups (`SectionTitle`) |

Small labels like chips, pills and buttons use 600.

### Radius and spacing

- Radius: `sm` 12 (inputs, buttons), `md` 16 (list groups, tiles), `lg` 20 (cards), `full` (chips, pills, round buttons). Bottom sheets use 28 at the top.
- Spacing: 4, 8, 12, 16, 20, 24. Screen padding 16, gap between cards 12, between sections 16 to 24.
- Touch targets at least 44px.

## Building blocks (`src/components/ui`)

- `ScreenHeader`: the one header for every screen. Without `onBack` (tab start screens Heute, Module, Einstellungen) it shows the subtitle above a large title. With `onBack` (all sub screens) it shows back button, title, a short summary and optional actions on the right. Do not build custom headers, do not add colored icon squares next to titles.
- `IconButton`: round 44px button for header actions. `active` tints the icon in the accent color (refresh running, search open).
- `Chip` / `ChipRow`: filter chips. Active chip is filled with `text` color. Optional dot in the lane or status color, optional count.
- `StatusPill`: small state label ("Heute", "1 Tag drüber", "Bald") with tones danger, warning, success, accent, neutral.
- `Fab`: create button bottom right with plus icon and a short label ("Todo", "Aufgabe", "Ort", "Eintrag"). Every list module uses it.
- `StateView`: the one loading, error and empty state. Loading and error fill the whole screen inside the safe area (nothing under the camera or status bar) with a soft round badge (spinner or alert icon), title and optional message. Empty is inline inside a `Screen`. Always use it for `isLoading` early returns, never a bare `ActivityIndicator`. Buttons that save show a white spinner and "Wird gespeichert" (`PrimaryButton` does this with `loading`).
- `Card`, `PrimaryButton` (primary, secondary = soft accent, danger = soft red), `Field`, `BottomSheet`, `StateView`, `SectionTitle`.
- `Chip` takes an optional `icon`, e.g. the GPS icon for the own location in Wetter.

## Animation

- Keep it subtle: things fade or grow in when they appear (300 to 900 ms, ease out), loops are slow and small.
- Use the native driver wherever possible (opacity, transform). Only SVG props like a stroke offset run on JS, and only once, never in a loop.
- Every animation checks `useReducedMotion()` and stays still when the user turned on reduced motion in the system settings.
- Weather: `components/weather/AnimatedWeatherIcon` for the big icons (Wetter hero, Heute card). Icons in lists (hours, days) stay static (`weatherIconForCode` with `isDay`, so nights get moon icons).

## Tab bar

Three tabs: Heute, Module, Einstellungen. The active tab gets a soft accent pill behind the icon.

## Language

All visible text is German (Einstellungen, Notizen, Abmelden). Lane names Haupt, Side, Uni stay as they are.

## Decisions to keep

These were decided on purpose, do not change them without asking:

- The todo widget on Heute (`components/todos/TodayTodosCard.tsx`) keeps its current look and layout. Only shared colors flow into it.
- The content of the Todos screen (lane filters, search, groups, rows, calendar view, everything in `components/todos`) keeps its current look. Only the header (`ScreenHeader`) and the create button (`Fab`) follow the design system there.
- Module: modules that are not available yet stay in the same grid as the active ones, under "Bald verfügbar", greyed out (opacity 0.5) with a "Bald" pill. Not a list.
- Watchlist: no tab switcher at the top. "Weiter schauen", "Demnächst" and the library are sections on one page, filtered by media chips.
- Einkauf: no Fab. Every market is its own section with an "Eintrag hinzufügen" row at the bottom, text is edited right in the row (Notion style). Checkboxes there are rounded squares, not circles.
- Before larger UI changes, make a mockup first and get it approved.
