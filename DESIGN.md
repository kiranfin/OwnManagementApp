# Design System

Rules for how the app looks. New screens and changes follow these rules so the app stays consistent.

- Canvas (all screens as boards): https://claude.ai/artifact/49cb4824-66d7-4d86-8d4f-df1f8867d7e3
- Design System (tokens, HeroUI Native mapping, component sizes): https://claude.ai/artifact/69a2eaad-6a3d-4639-bfcc-c465155d192a

The look is a notebook: paper background, white surfaces with hairline borders, no shadows on cards,
one accent color. The base library is HeroUI Native with Uniwind (Tailwind 4 for React Native).

## Stack

- HeroUI Native for Button, Switch and Skeleton (wrapped in `src/components/ui`). Everything else is
  built from React Native primitives with `className`.
- Uniwind only handles `className` on core React Native components (`View`, `Text`, `Pressable`,
  `TextInput`, `ScrollView`, `Modal`, `Image`). Third party components need `withUniwind`
  (see `ui/SafeArea.tsx`), otherwise the classes are silently ignored.
- Font: Figtree (400, 500, 600, 700). Classes use `font-normal`, `font-medium`, `font-semibold`,
  `font-bold`. Plain style objects use `fonts` from `src/theme/fonts.ts`. Never `fontWeight`.

## Tokens

`src/theme/palette.ts` is the single source of every color. `npm run theme:build` writes
`src/theme/theme.generated.css` (the CSS variables of the default accent). At runtime
`applyTheme` pushes the chosen accent and mode into Uniwind, so classes and `useTokens()` always agree.
Never edit the generated file by hand.

### Accent and background

The accent (Tinte, Salbei, Mohn, Senf, Pflaume, Petrol) changes more than the buttons:
paper, sunken surfaces, lines and all ink colors take the hue of the accent
(`resolveTokens` re-hues them, lightness stays as designed). White surfaces stay white in light mode.

### Using colors

- In classes: `bg-paper`, `bg-surface`, `bg-surface-sunken`, `border-line`, `text-ink`, `text-ink-soft`,
  `text-ink-muted`, `bg-accent`, `bg-accent-soft`, `text-accent-text`, `text-on-accent`, `bg-danger-soft`,
  `text-danger-text`, `bg-tag-blue` and the other tag pairs. Prefer this.
- In plain values (icon colors, SVG, animated colors): `useTokens()`.
- No hex or rgba values in screens. Exceptions are listed in `src/theme/tokens.ts` (`overlay`: shadows, modal scrim,
  white text on photos) and transit line colors in `src/utils/transit.ts`. Market colors in Einkauf are chosen by the user and live in `src/utils/shopping.ts`.

### Typography

Use `Text` from `ui/Text` with a variant. 700 is the heaviest weight.

| Variant | Use |
| --- | --- |
| `numeral` | The big date on Heute, the temperature in Wetter |
| `h1` | Large title on tab start screens |
| `h2`, `h3` | Article title, sheet title and sub screen title |
| `h4`, `h5`, `h6` | Card and section headings, row titles |
| `bodyL`, `body`, `bodyS` | Reading text, default text, meta |
| `caption` | Small labels, pills, counts |
| `label`, `labelS` | Buttons, chips, field labels |

### Radius and spacing

- Radius: `xs` 6 (tags, checkboxes), `sm` 12 (inputs, buttons, tiles), `md` 16 (cards, list groups), `lg` 24 (sheets).
  `rounded-full` for chips, pills and round buttons (`global.css` overrides the Tailwind default, because
  `calc(infinity * 1px)` does not work in React Native).
- Spacing: 4, 8, 12, 16, 20, 24. Screen padding 16, gap between blocks 16.
- Touch targets at least 44px.

## Building blocks (`src/components/ui`)

- `Screen` (`layout/Screen`): page on paper inside the safe area, scrolls, padding 16, gap 16. Use `SafeArea`
  directly for screens with their own scroll container (pull to refresh).
- `ScreenHeader`: the one header. Without `onBack` (Heute, Module, Einstellungen) subtitle above a large title.
  With `onBack` back button (or `onClose` with an X for editors), title, short summary and optional actions.
- `Button` (primary, secondary = soft accent, outline, ghost, danger, danger-soft, danger-text), `IconButton`, `Fab`.
- `Card`, `ListGroup` with `ListRow` and `IconTile`, `Chip` and `ChipRow`, `Segmented`, `Tag`, `StatusPill`.
- `Field` (labeled input with focus and error state, `hideLabel` and `inputClassName` for editors), `SearchField`, `Checkbox` (rounded square), `TodoCheck` (round), `Switch`.
- `BottomSheet`, `Toast` (one action, hides itself), `StateView` (loading, error and empty in one look),
  `SkeletonRows` for list screens while data loads.
- `TabBar`: three tabs (Heute, Module, Einstellungen). The active tab gets a soft accent pill behind the icon.
- `UiKitScreen` (Einstellungen, only in dev builds) shows every component in all states.

## Notes patterns (`src/components/notes`)

- List: pinned notes first under "Angeheftet", then "Alle Notizen". One `NoteRow` per note (title, two lines of
  plain text preview, tags and the date), long press opens pin and delete. Tag chips filter, the search icon opens a `SearchField`.
- Tags are lowercase and get a stable `Tag` color from `tagTone`. The tag input turns text into chips with a comma or enter.
- Detail and editor preview share `NoteBody`: markdown through `NoteMarkdown` (body-l 17/24, headings 18 to 22 semibold or bold,
  tables on surface with line borders, inline code on sunken, links in accent text, rounded images) and real `Checkbox` rows for `- [ ]` items.
  Ticking an item rewrites that one line and saves at once.
- Heute widget `TodayNotesCard`: up to three pinned notes (title and one line of preview) under a pin icon and "Alle". It is hidden
  while no note is pinned and sits last in the default widget order.
- Delete hides the note and shows a `Toast` with "Rückgängig" for five seconds. The backend can not restore, so the delete
  request is sent only after that time (`noteDeletion.store`).

## Animation

- Keep it subtle: things fade or grow in when they appear (300 to 900 ms, ease out), loops are slow and small.
- Use the native driver wherever possible. Every animation checks `useReducedMotion()`.
- Weather: `components/weather/AnimatedWeatherIcon` for the big icons. Icons in lists stay static.

## Language

All visible text is German, "du", sentence case, no exclamation marks, dates in words ("Mi, 9. Dez.").
Lane names Haupt, Side, Uni stay as they are.

## Decisions to keep

These were decided on purpose, do not change them without asking:

- Todos: calendar variant A, fixed row height, entries are cut off, no "+n".
- Module: modules that are not available yet stay in the same two column grid under "Bald verfügbar",
  at opacity 0.5 with a "Bald" pill. Not a list.
- Watchlist: no tab switcher at the top. "Weiter schauen", "Demnächst" and the library are sections on one page,
  filtered by media chips.
- Einkauf: no Fab. Every market is its own section with an "Eintrag hinzufügen" row at the bottom, text is edited
  right in the row (Notion style). Checkboxes there are rounded squares, not circles.
- Before larger UI changes, make a mockup first and get it approved.
