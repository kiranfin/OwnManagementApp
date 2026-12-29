# Design System

Rules for how the app looks. New screens and changes follow these rules so the app stays consistent.

- Windows app (shell and every module for a wide window, approved, plan `plans/windows-app.md`; the frame is built: window, title bar, sidebar, search, dialogs and side panel; Heute, Todos, every module and the settings have a layout of their own): https://claude.ai/artifact/BGUXPgNNyDRtcme4VsymhR
- Vorlesungen Modul (page with hero and semester strip, weeks, "Ohne Woche", connect, link subjects, check dates, wide Heute widget; board "HeuteHalb" is not built; approved 2026-12-22, plan `plans/lectures.md`): https://claude.ai/artifact/W8JtiXRgdnhPf5zDVQuRVE
- Smooth UX Pass (motion, sheets, toast, watchlist link, profile picture, swipe and press feedback; built 0.25.0, plan `plans/smooth-ux-pass.md`; page "Abläufe" holds the open flow audit proposal, `plans/ux-flow-audit.md`): https://claude.ai/artifact/Ar5189sbXtkSuRddirUKyU
- Server Prüftypen (Webseite, Minecraft, Port, Dienst: type tiles, icon tile with corner dot, warning tone, detail sheets per type; approved and built 2026-12-18, plan `plans/server-check-types.md`): https://claude.ai/artifact/25f9Hcu4T8nmUt6kmRXyHe
- Server Modul UX Redesign (server page, overview with plus menu, backend sheet and form, agent reinstall; approved 2026-12-18, plan `plans/server-ux-redesign.md`): https://claude.ai/artifact/Y8BZUSGFFP3Xa86t7LzVsq
- Server verbinden (empty first open with only "Neu verbinden", 3 step connect sheet with name and address, live status, backend pick; approved 2026-12-17, plan `plans/server-connect-2.md`): https://claude.ai/artifact/1QDK2yHVx7oeQ8hPX2M9mW
- Server, mehrere Server (board "Gewählt: B mit Übersicht und Details aus C" is the one to build, A, B and C are the variants it came from): https://claude.ai/artifact/BgTXsyDxJGknjZfC2cpkSg
- Uni Widget Varianten (Heute variant E "Woche" and homescreen variant 3 "Woche" were chosen): https://claude.ai/artifact/2pMArTYg58dEK9VtsXjbzW
- Uni Stundenplan und Abgaben (timetable, deadlines, exams, setup, assign; its Heute widget is replaced): https://claude.ai/artifact/ShEkyq5LzemAmgdSRXnzEn
- CoC und Tischtennis 2 (war board, match ticket, Heute cards; replaces the first canvas): https://claude.ai/artifact/D9ceGQTeSSbyM5rRDRQm2s
- CoC und Tischtennis, first canvas ("App nicht installiert" alerts are still valid from it): https://claude.ai/artifact/SRuborUv2Dw3T4STe5AjGS
- Health (calories, water, weight, goals; 17 boards): https://claude.ai/artifact/YKbuieVXRu3SSHRbux2txk
- Canvas (all screens as boards): https://claude.ai/artifact/49cb4824-66d7-4d86-8d4f-df1f8867d7e3
- Design System (tokens, HeroUI Native mapping, component sizes): https://claude.ai/artifact/69a2eaad-6a3d-4639-bfcc-c465155d192a
- Geteilter Haushalt (settings, invite, join, shared routines and markets, push): https://claude.ai/artifact/T6Jv5DyyUFFW9nDWpYDdzB
- Haushalt Redesign (tile D and sheet A were chosen): https://claude.ai/artifact/P7EYiwY6TNw6m8uwRyQcZq

The look is a notebook: paper background, soft off-white surfaces with hairline borders, no shadows on cards,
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

`src/theme/palette.ts` holds the base tokens and the accent presets, `src/theme/accent.ts` derives accent colors for any hue and
`src/theme/resolveTokens.ts` merges them (the one place that builds the full token set). `npm run theme:build` writes
`src/theme/theme.generated.css` (the CSS variables of the default accent). At runtime
`applyTheme` pushes the chosen accent and mode into Uniwind, so classes and `useTokens()` always agree.
Never edit the generated file by hand.

### Accent and background

The accent is one of six presets (Tinte, Salbei, Mohn, Senf, Pflaume, Petrol) or any color from the picker behind "Weitere Farben" in Einstellungen
(`customAccentTokens`: light mode uses the picked color, dark mode a lightened version; either is darkened or lightened further
only until button text and accent text reach a contrast of 4.5). Every picked color tints them like a preset, only a pure gray (no hue) leaves them neutral. It changes more than the buttons:
paper, sunken surfaces, lines and all ink colors take the hue of the accent
(`resolveTokens` re-hues them, lightness stays as designed; the tint is matched by perceived chroma, so every hue is equally visible, red and blue included). Surfaces in light mode are a soft off-white (close to paper) so cards do not contrast too hard.

### Using colors

- In classes: `bg-paper`, `bg-surface`, `bg-surface-sunken`, `border-line`, `text-ink`, `text-ink-soft`,
  `text-ink-muted`, `bg-accent`, `bg-accent-soft`, `text-accent-text`, `text-on-accent`, `bg-danger-soft`,
  `text-danger-text`, `bg-tag-blue` and the other tag pairs. Prefer this.
- In plain values (icon colors, SVG, animated colors): `useTokens()`.
- No hex or rgba values in screens. Exceptions are listed in `src/theme/tokens.ts` (`overlay`: shadows, modal scrim,
  white text on photos) and transit line colors in `src/utils/transit.ts`. Market colors in Einkauf are chosen by the user and live in `src/utils/shopping.ts`.
  The close button of the Windows title bar turns the red of Windows on hover (`src/desktop/TitleBar.tsx`).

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
- `Card`, `ListGroup` with `ListRow` and `IconTile`, `Chip` and `ChipRow`, `Segmented` (`dense` for four segments), `Tag`, `StatusPill`.
- `Input` is the only text input of the app (lint forbids React Native's `TextInput`): it holds the typed text itself, so it works inside a `BottomSheet`. Reshape typed text (digits, upper case) with its `format` prop, never only in `onChangeText`.
- `Field` (labeled input with focus and error state, `hideLabel` and `inputClassName` for editors), `SearchField`, `RadioList` (single choice on a surface, round indicator on the right, optional second line), `Checkbox` (rounded square), `TodoCheck` (round), `Switch`.
- `BottomSheet` (no native window: it hands its layer to `SheetHost` in the app root, so it covers the whole screen including the tab bar; scrim fades, the sheet slides; handle and title row drag down to close, a flick or 120 px closes, `onClosed` runs after it left; the keyboard pushes the content with `react-native-keyboard-controller`, back dismisses the keyboard first; `maxHeight` sits on the sliding wrapper and the panel shrinks into it, a percentage height on the panel itself left an empty band under tall sheets). Sheets that return `null` without data cannot slide out, keep the last data while closing (see `FoodAmountSheet`). `Dialog` is the centered sibling with the same flags.
- Toast: `showToast({ text, tone?, icon?, action? })` from `store/toast.store.ts`, drawn by the one `ToastHost` in the root, which sits after the `SheetHost` and so is above sheets. The look is `ToastCard`: a raised surface card (radius 16, hairline, shadow) with the tone in a small soft disc (`success` green check, `info` accent i, `error` red alert, `deleted` sunken trash; `icon` replaces the tone icon, e.g. a drop for water), the text and at most one action as a soft accent pill. A toast with an action shows its time left as a 2 px accent bar along the bottom edge. It rises and grows in, a replacement nudges in place, a swipe to the side dismisses it. It sits above the tab bar and rises with the keyboard. Screens never own a toast. Undo windows are `DEFAULT_TOAST_MS` (5 s) unless the flow needs another.
- Alerts and confirmations: never the system `Alert.alert` or any other native dialog (the user decided this on 2026-12-19). `showAlert(title, message?, buttons?, { tone? })` from `store/alert.store.ts` has the same arguments as `Alert.alert` and queues the dialogs, `AlertHost` (mounted once in `App.tsx`) draws them on the `Dialog` card: a soft disc with the tone icon (`error` red alert, `warning` amber triangle for a question with a consequence, `info` accent i, `success` green check), the title centered, the message in soft ink and the buttons. One or two buttons share a row (cancel first, an outline `Button`), three stack with the cancel button last; a `destructive` button is the red `danger` `Button`, the others are primary. Without `tone` it follows the buttons (a red button is `warning`, several buttons `info`, a lone OK `error`), so failure messages need nothing and neutral hints (a missing permission, a missing name) pass `{ tone: "info" }`. A button closes the dialog first and then runs, so it may open the next one. The scrim and the back button dismiss without running a button. Anything else that would come from Android or iOS as a popup (confirm, picker, prompt) is built as a component the same way: a `Dialog` or `BottomSheet` in the design system. Only what the OS owns stays native: the share sheet, the photo and file picker and permission prompts.
- `Avatar` (24, 32, 64, 112): profile picture or initials (accent for you, plum for the other person), `ring` for corners and stacks. The signed in user's own picture shows the local copy (`avatarPreviewUri`) right after choosing. It replaces the old `PersonBadge`. Photos come from `/users/<id>/avatar` with the token (`authedImageSource`).
- `SwipePager` (months, weeks: neighbours sit beside the page, the finger drags real content, 30 % of the width or a flick over 600 px/s commits, `go(direction)` slides for the arrow buttons, haptic tick on commit). Every page has a fixed slot on an endless strip, so after a slide nothing jumps back and the page on screen is never built again; only the new neighbour is. Pages are memoized on their anchor string (`pageAnchorIso`), never on the offset. `fill` stretches the pages to the pager height (todo calendar), otherwise it takes the height of its tallest page. Used by the todo calendar, the birthday calendar and the date dialog. `DaySwipe` steps by one day, week or month where neighbours are not rendered (Health, Kantine, Schritte, Uni week): the content follows 35 % damped, and every change of `pageKey` (swipe, day strip, arrows) slides the new content in from its side. Their day and week queries keep the last data (`keepPreviousData`), shown faded through `pending` until the new one arrived, so a step never flashes a skeleton. `slide={false}` (Health and Schritte) keeps the content in place: no drag follow, no slide, only the fade and the counting numbers. The arrows stay for screen readers and for tapping.
- `PressableScale`: the one press feedback for tiles, cards and rows that open something (scale 0.97, rows 0.99, opacity 0.88, `duration.fast`). With reduced motion only the opacity changes. Every other pressable (small icon buttons, plain rows) uses the one opacity `active:opacity-70`, no other value. `Card`, `ListRow`, `TodayWidget` (when it has `onPress`), `ModuleGrid` tiles and Haushalt tiles use it already.
- `LoadingIndicator` has `size="inline"` (small tiles) for spots inside a sheet or form; `LoadingLine` is that small loader in front of one line of text (location being read, forecast loading, online search running); a waiting spot that only had text before uses it. No raw `ActivityIndicator` except the `Button` spinner and white spinners on photos.
- `StateView` (loading, error and empty in one look; loading uses `LoadingIndicator`, four rounded tiles where an accent highlight runs around clockwise and the active tile grows for a moment),
  `SkeletonRows` for list screens while data loads.
- `NoticePanel`: inline notice in place of a module's main block (radius 24, centered icon, title, text, at most one action) that keeps
  the rest of the screen visible. Neutral = dashed `line-strong` outline for "could not load", a tag tone (amber, green) fills it in the
  module color for a calm "nothing right now".
- Pull to refresh: `Screen` takes `onRefresh` (a `refetch`) and shows the shared `RefreshControl` (`hooks/usePullRefreshControl`, at least 600 ms so it does not flicker). Screens with their own scroll view use the same hook.
- `StaleNotice`: slim muted line under the header ("Stand von 14:02, nicht aktualisiert" and a text action "Erneut versuchen") when a refresh failed but cached data is still on screen. Takes the query, renders nothing while it is fine. The full error `StateView` is only for `isError && !data`.
- `ProgressBar`: accent fill on a sunken track (`color` gives a course color on the same track). With `tone` amber or green it sits on that tag background (fill in the tag text color,
  track in the same color at 20 %), `reverse` fills from the right (opponent side), `thin` is 4px. The fill is `AnimatedFill`: it grows from empty when it appears and glides to a new value (`duration.slow`); the macro bars and the water segments (one after the other, `stagger`) use it too.
- `ProgressRing`: round progress with rounded ends from the top (`react-native-svg`), color and track passed in, content in the middle. It fills from empty and glides to a new value on the UI thread. Used for steps (168 on the Schritte screen, 64 on Heute) and the calorie ring (128, warning color over the budget).
- `CountUpText`: a number that counts to its new value (`duration.slow`, `easeOutJs`) instead of the text being swapped, e.g. kcal, macros and water when the day changes or a glass is added. The first value shows at once. Use it where a number changes in place.
- Icons: lucide through `ui/icons.ts`. Props that take an icon use `IconComponent` (color and size), so own drawn icons fit too:
  `PaddleIcon` (table tennis paddle with ball, lucide style) and `ToothIcon` because lucide has none.
- `Stepper` is for a number that can also be typed, `ValueStepper` (label, minus, formatted value, plus) for values that are only stepped, like a clock time or a duration.
- `ColorPicker`: hue ring (44px thick) with a saturation and brightness square inside, one draggable thumb each. The choice is saved
  when the finger lifts. Screen readers adjust the hue and the square with actions. The white, black and pure hue colors of the palette
  are drawn in the component itself, they are not theme colors. Only shown after "Weitere Farben" in `AccentPicker`.
- `TabBar`: three tabs (Heute, Module, Einstellungen). The active tab gets a soft accent pill behind the icon.

## Windows window (`src/desktop`)

- `DesktopFrame` adds `DesktopStyles` to the web build and, inside the Windows window, puts the `TitleBar` above the app. The
  phone gets neither.
- `TitleBar`: 48 px on paper, three window buttons 46 px wide over the full height (lucide icons, 15 px, hover is the sunken
  surface, close is red with a white cross). Signed in it has the sidebar switch, back and reload on the left and the search
  field (at most 460 px) in the middle. The bar drags the window, a double click maximizes. The drag
  area is marked with `data-window-drag` (CSS `app-region`), buttons, dialogs and menus are cut out of it. Never use Tauri's
  `data-tauri-drag-region`: after a short click it no longer moves the window.
- `Sidebar`: 248 px, 56 px with icons only (below a window width of 1008 px or folded with Strg B). Entries are 32 px high,
  radius 8, the icon in the module tone, the count in muted ink, the current one on the sunken surface in bold. Group names are
  `caption` and fold their group. Name and settings sit at the foot.
- The page has a hairline to the title bar and the sidebar with a rounded top left corner. It is a centered column of at most
  720 px (`PAGE_MAX_WIDTH`) with 20 px top and bottom and 28 px at the sides (20 px in a narrow window). A page made for a
  wide window sets `columnWidth` (Heute 1240 px, Todos the whole window).
- Sheets: a dialog 520 px wide in the middle over the scrim, or for details a panel 392 px wide on the right with a hairline.
  The panel narrows the page, below 1008 px it floats over it with a shadow. A click beside either or Esc closes it, except
  for the panel of Todos (`beside`): the page stays usable and another click swaps what the panel shows. `Dialog` stops at
  440 px, the toast sits bottom right.
- Quick entry (`QuickEntry`): its own window of 560 x 132 px in the middle of the screen, above all others, on paper with a
  hairline: title, one input, one line that shows the recognized day and lane or what went wrong. Enter saves and closes, Esc
  or a click elsewhere closes.
- The version row under Windows (`UpdateRow`) has one small button on the right: outline "Nach Updates suchen", primary "Jetzt neu starten" once a newer version is there. The subtitle says what the last search found.
- Settings of this PC (`DeviceSettingsGroup`) are normal `ListRow`s with a `Switch`, under Windows and Benachrichtigungen.
- `SearchPalette`: 600 px, 88 px from the top, groups "Aktionen", "Gehe zu" and "Todos", the marked row on the sunken surface.
- `ContextMenu` (`useContextMenuStore.open({ items, x, y })`): 252 px, rows of 36 px with icon and label.
- Hover lays 6 % ink over everything with a button role, keyboard focus is a 2 px accent ring, scrollbars are thin.
- Heute: two columns once the page is 640 px wide (1.35 to 1 with at least 250 px on the right, from 900 px 1.9 to 1 with at
  least 280 px), one below that. Left the todo card (two weeks, rows of 110 px, chips without times), then the wide widgets,
  two in a row where each gets 220 px. Right weather, Bus und Bahn, birthdays, Health and the small tiles. In one column
  weather, Bus und Bahn, birthdays and the todo card come first. "Widgets anordnen" shows the same list as the phone, at most
  720 px.
- Todos: title, counts, search, the switch Kalender/Liste and "Neues Todo" in one row, below it the lanes and the month with
  chevrons and "Heute". The month fills the window, every week gets the same share, entries are cut off, never "+n". Chips
  show their start time unless the window is narrow or the panel is open. A click on a day opens it in the panel with its
  todos and a quick add, a click on an entry opens the todo there.
- A module page starts with `PageHeader`: title, a muted summary and the actions on the right.
- Haushalt: tiles in a grid (at least 280 px each) under "Fällig", "Demnächst", "Heute erledigt" and "Ohne Termin". A click
  opens the routine in the panel with its history, another tile swaps it.
- Einkauf: one column per market. Notizen: a 300 px list with search and tags beside the open note, a right click pins or
  deletes. Geburtstage: the next three as cards above the whole year, one block per month.
- Health: "Tagebuch" and "Verlauf" as a switch in the header, two columns. Steps and sleep only show what the backend has.
- Uni: the week from Monday to Friday (the weekend only with entries) as a timetable from 8 to 18, wider when something
  lies outside. Overlapping dates share a column, a line marks now, submissions sit in the row "Fristen". Deadlines and
  exams on the right, a course opens in the panel. Vorlesungen: the hero over the chosen week and the subjects "Ohne
  Woche", a column of the strip picks the week.
- Kantine: one column per day of the week, closed days say so, the diet chips count over the week. A meal opens in the
  panel. Bus und Bahn: the connections as a list, the chosen one in detail beside it (no later departures, the app does
  not load them).
- Watchlist: "Weiter schauen" above a grid of covers, search and import in the header, no list view. News: the list
  beside the article, links inside an article stay in that pane with back and forward.
- Wetter, Tischtennis, Clash of Clans and Randomizer: two columns that wrap below each other. The Randomizer also rolls
  with the space bar.
- Todo rows (list and day panel) are 44 px: check, title, when and lane, the list also "Mehr Aktionen" on hover and focus. A
  right click on a todo offers Erledigt, Auf morgen verschieben and Löschen. Read only entries have no menu and open their
  own dialog.

## Notes patterns (`src/components/notes`)

- List: pinned notes first under "Angeheftet", then "Alle Notizen". One `NoteRow` per note (title, two lines of
  plain text preview, tags and the date), long press opens pin and delete. Tag chips filter, the search icon opens a `SearchField`.
- Tags are lowercase and get a stable `Tag` color from `tagTone`. The tag input turns text into chips with a comma or enter.
- Detail and editor preview share `NoteBody`: markdown through `NoteMarkdown` (body-l 17/24, headings 18 to 22 semibold or bold,
  tables on surface with line borders, inline code on sunken, links in accent text, rounded images) and real `Checkbox` rows for `- [ ]` items.
  Ticking an item rewrites that one line and saves at once.
- Heute widget `TodayNotesWidget`: up to three pinned notes with title and the start of their text (four lines for a single note, two for several). It is hidden
  while no note is pinned and sits last in the default widget order.
- Delete hides the note and shows a `Toast` with "Rückgängig" for five seconds. The backend can not restore, so the delete
  request is sent only after that time (`noteDeletion.store`).

## Heute (`src/components/today`)

Variant E "Farbige Widgets" of the Heute canvas (https://claude.ai/artifact/Meoome7tWRCSE6ZqFLp1hD).

- The Watchlist widget shows the cover of the next episode behind its plum color: `TodayWidget` has a `background` slot (clipped to the corners, no touches), the plum layer on top has `widgetCoverLayerOpacity` (0.85), Android blurs the cover by 2. Without a cover or when it fails to load the plain plum tile stays.

- `TodayWidget`: a colored widget, radius 24 (`rounded-lg`), padding 16, no border. Each module keeps its tag color:
  Wetter blue, Bus und Bahn teal, Geburtstag red, Haushalt green, Mensa amber, Nachrichten stone, Watchlist plum,
  Server dark (`bg-ink`), Notizen surface. Text and icons use the matching `-text` color (`todayWidgetText`).
  Lists and dishes inside a widget sit on a `bg-surface` inset.
- `TodayWidgetGrid` wraps widgets: `full` widgets take a row, `half` tiles (150 high) pair up. A half tile without a neighbour
  grows to the full width, and widgets without data render nothing, so the page follows what is there today.
- Fixed order: date, Wetter, Bus und Bahn next to Geburtstag, Todos calendar, then the movable widgets.
  Wetter is about today: temperature now, feels like, today's high and low, a rain sentence for the next 12 hours and a strip of the coming hours ("Jetzt", "14 Uhr").
  Next to a birthday (today or tomorrow) Bus und Bahn is a half tile with the next departure only. Without one it spans the row
  and lists up to three departures as rows, so at least two whenever there are two.
- Mensa shows the two main dishes with photos, Nachrichten the top story with a large image and two more headlines with thumbnails.
- The reorder button swaps the page for `TodayReorderList` (one row per widget with up and down buttons).

## Health (`src/components/health`)

Canvas "Health" (link at the top). Calories, water, weight and goals. Red and blue tones: calories are `tag-red`, water is `tag-blue`.

- Meals use fixed tiles and tones (`MEAL_META`): Frühstück sun amber, Mittagessen utensils green, Abendessen moon plum, Snacks apple red.
  The meal switch in sheets and search is `Segmented` in the order Früh, Mittag, Abend, Snack (`MEAL_SEGMENTS`).
- `CalorieRing` is 128 with a 12 stroke: red while under the budget, warning colored over it, the remaining kcal in the middle. Next to it Ziel, Gegessen and the activity kcal; below it three macro bars
  (Eiweiß blue, Kohlenhydrate amber, Fett plum). `WaterSegments` are ten segments, `WaterGlass` is the big glass of the Wasser screen.
- The amount is a bottom sheet, not a screen (`FoodAmountSheet`): `Stepper` in steps of 10, portion chips ("Zuletzt", "1 Scheibe", "100 g"), a red box with the live kcal and macros, a sunken box
  with the values per 100 and the meal switch above the "Zum Abendessen hinzufügen" button. The same sheet picks combo ingredients (`submitLabel`).
- The day strip shows seven days ending today. The dot under a day is green in goal (90 to 105 % of the budget), red over it, and empty without entries.
- Offline: a warning banner "Offline. N Einträge werden gesendet, sobald du wieder online bist." Changes are written into the cached day at once and wait in the outbox (`nutritionOutbox`).
  Copying, clearing a meal, canteen dishes, combos and own foods need a connection.
- Heute shows one widget (variant "Ein Widget"): the red `TodayWidget` with the remaining kcal, a bar and a water inset with a "+ 250 ml" button. It is hidden until there is an entry or a saved profile.
- Charts are plain `react-native-svg` (`KcalBarChart`, `WeightChart`) with geometry in `utils/chartGeometry.ts`. Green in goal, red over.
- Data from Open Food Facts is marked "Daten von Open Food Facts" under the results.
- Schritte (canvas "Health Schritte", https://claude.ai/artifact/VbntsfcDvVh5Eci9kCYpBY) are green: `tag-green` fills, `tag-green-text` for bars, ring and reached days.
  The Tagebuch has a `StepsCard` under the calorie ring (number, bar, Strecke, Aktiv, Bis zum Ziel; a connect card when Health Connect is off; hidden on iOS).
  The Schritte screen has Tag (`ProgressRing` 168 with a 14 stroke, hours, streak, last 7 days), Woche (bars with the goal line and a day list) and Monat (calendar: filled at the goal, tinted over half).
  Bars that reached the goal are dark green, the others light. `StepGoalSheet` sets the goal in steps of 500 with presets, the step length and the "goal reached" notification (once a day).
  Heute has its own green card "Schritte" (variant "Eigene Karte") right after Health, hidden until steps are switched on.
- Zähne (canvas "Health Zähneputzen", https://claude.ai/artifact/QDVz8rfWbYhEGf25mVcMNc) is teal (`tag-teal`), icon `ToothIcon`.
  `BrushingDots` is one circle per brushing the day wants, filled when done and dashed while open (large with a check in the hero, small in the Tagebuch row and the Heute tile).
  `BrushingBar` shows one brushing against the goal mark, split into too little pressure (light teal), good (teal) and too much (warning color), grey for a typed entry.
  The page has Tag, Woche (bars per brushing, a dashed block for a missed one) and Monat (calendar: filled when complete, tinted when partly). The Tagebuch row sits under Schlaf.
  "Bürste und Ziel" is a page of its own with the search, the connected brush and the goal. The Heute tile is a teal half tile, "1 von 2" with what is missing or the streak,
  hidden until a brush is connected or something was brushed in the last two weeks. There is no homescreen widget and no reminder.
- Widgets Health (red, kcal and a water inset) and Wasser (blue, a bar and "+ 250 ml") add a glass from the homescreen without opening the app (`ADD_WATER`). They leave out the hot day bonus, the widget has no weather at hand.

## Geteilter Haushalt (`src/components/household`)

Canvas "Geteilter Haushalt" (link at the top). Two people share routines (Haushalt) and markets (Einkauf).

- Shared markets carry the `Users` icon behind the count in their header. Private entries have no marker.
- In Einkauf the other person's
  `Avatar` (24) sits right of the entry: who wrote it down, or who ticked it off once it is checked.
  Own entries have no avatar. The item sheet says "Hinzugefügt von" and "Abgehakt von".
- The "Geteilt" switch (`SharedSwitch`, sunken row with a `Users` tile) is in the routine and market sheets and only shown to people
  who are in a household. New entries are shared by default.
- Einkauf and Haushalt ask for changes every 8 seconds while the screen is focused and the user is in a household (`useSharedPollInterval`).
  Einkauf pauses while own changes run or wait in the outbox. Heute keeps the normal refresh.
- Haushalt tiles (variant D of the Haushalt Redesign canvas): icon, round check, title and one status line, nothing else.
  The tile is tinted by its status (`householdStatusTone`): red overdue, orange due today, green upcoming, neutral when not planned.
  Done today is transparent with a light green outline, green icon tile, green check and green status. The grid gives every tile
  exactly half the measured width, so a lone tile in the last row is not wider. The icon tile is 48 with a 26 icon. In a household a ringed `Avatar` (24) sits on the corner of the icon: whose turn it is,
  or who finished it today. Both and private routines have no badge. No filter chips, the header says "2 fällig, 1 erledigt".
- The detail sheet (variant A) has no inner box: icon in the status color, title, Bearbeiten (pencil) and Löschen (trash, asks first)
  as icons in the header. The status is the large line ("2 Tage drüber"), the date under it, then quiet rows (Wiederholung, Zuständig, Zuletzt)
  and one "Erledigt" button. "Zuständig" in the routine sheet is a row of chips
  (Ihr beide, Ich, the other person, Abwechselnd) instead of the segmented control of the canvas: four options plus names do not fit
  a segment on a phone. It only exists in a household of two. The edit sheet ends with "Verlauf" (three entries, "Alle anzeigen"
  opens the rest page by page).
- Profile picture: Einstellungen starts with a `ProfileCard` (64 avatar with a camera badge, name, email) that opens `ProfileSheet` (112 avatar, "Foto wählen" or "Foto ändern", "Entfernen" with a confirm, name field). The photo is cut square by the system crop and shrunk to 256 px JPEG. The household rows show both avatars stacked, member rows and the assign chips show the avatar left. Only you and people in your household can load a picture, anyone else gets a 404.
- Einstellungen, Benachrichtigungen has a "Geteilter Haushalt" row with a switch (`SharedPushRow`) in the module group, only in a household.
  The messages use the Android channel "Geteilter Haushalt". Tapping one opens Einkauf or Haushalt.
- The code is shown large in the invite sheet and typed into six boxes (`CodeBoxes`). The link is handed to the system share sheet,
  which also has the copy action, so there is no own copy button.

## Clash of Clans and Tischtennis (`src/components/coc`, `src/components/tischtennis`)

Canvas "CoC und Tischtennis 2" (link at the top). Both modules show a small part of the user's own apps, the rest stays there.

- Tones as in `modules.ts`: Clash of Clans amber, Tischtennis green. Each screen has one big block in its tone at the top (radius 24, padding 20),
  everything else is quiet surface. Both have a half size card on Heute (`TodayCocWidget`, `TodayTischtennisWidget`) that renders nothing
  while the module is not set up.
- "App öffnen" pattern: an `IconButton` with `ExternalLink` in the `ScreenHeader` actions ("In CoC Tracker öffnen", "In MyTTR Tracker öffnen").
  The war board opens `coctracker://war`. When the app is missing `openExternalApp` shows an alert, with a "Kiranfin Store öffnen" button for
  CoC Tracker and only "OK" for MyTTR Tracker.
- CoC screen: name and clan as header subtitle. `CocWarBoard` is the score board: phase (caption, upper case) and team size or league round on
  top, both clans with stars as `numeral` (opponent dimmed) and an amber destruction bar each, battle day progress with countdown and end time
  below. In preparation it names the opponent large and shows the league round dots. `CocAttacksRow` lists the player's attacks as slots
  (dashed ring = open, green check = done; warning title while attacks are open). `CocProfileStrip` is one row of three facts. No clan and
  no war are amber `NoticePanel`s, a war that cannot load is a neutral one, offline adds a warning note with the profile time. "Stand" and the
  Supercell hint sit in the footer under "Account ändern". The connect form starts with an amber intro block.
- Tischtennis screen: club as header subtitle, team filter as a sideways chip row (`TischtennisTeamFilter`), the next meeting as a green
  ticket (`TischtennisNextMatch`: weekday, day as `h1`, month on the left; "Heute", "Morgen" or "Nächstes Spiel", opponent, place, time and
  league on the right), the following ones by month (`TischtennisMatchList`) with a date tile that is green for home and sunken for away.
  The league is only shown with all teams. Season over is a green `NoticePanel`, a failed load a neutral one. Setup is two steps with step
  bars and the question as title (club search, optional team).

### Matches in the calendar

Mockup shown and approved in the chat on 2026-12-21 (no canvas artifact).

- Under the next match ticket a `ListGroup` row "Im Kalender" (green calendar tile): the chosen team names or "Aus" as subtitle, one dot per team color, chevron.
  The sheet has one row per team (name, league, `Switch`) with `ColorChoice` below while it is on. A new team gets Türkis, Pflaume, Rot, Blau, Senf, Grün, Stein in this order,
  because Grün, Senf and Stein already mean Uni / Work, Side and Samsung in the calendar.
- A match is a read only calendar entry titled with the opponent only; the color says which team plays. No check and no swipe. In the day popup and the list
  the paddle icon in the team color stands where the check is, with a "Tischtennis" badge in that color (`SourceBadge`). Lane filters hide matches.
- A tap opens `MatchSheet`: badge, own team with "gegen" or "bei", opponent, rows for date and time, Heim or Auswärts with the hall address, league, and
  "In MyTTR Tracker öffnen".
- `ColorChoice` (`src/components/ui/ColorChoice.tsx`) is how a color is set: preset dots (44px targets, ring on the chosen one) plus "Weitere Farben", which unfolds the
  color wheel (`ColorPicker`). Used by Uni courses, Tischtennis teams, servers and shopping markets. A color of the wheel is stored as `#RRGGBB`; boxes and text
  take their tones from `theme/userColor.ts` (contrast safe like a custom accent), dots and icons the color itself. `useColorLook` gives the classes or styles.
  `tagInk` and `tagTone` (`ui/tagInk.ts`) turn a color into its text color or tag tone.

## Todos, Watchlist and Geburtstage extras

Built without a canvas on purpose (the user asked to skip the mockup), from the existing building blocks only.

- Todos (`src/components/todos`): the "Wiederholen" row sits in the same `ListGroup` as "Endet am" and "Erinnerung" (only with a date) and shows
  the label as its second line ("Jeden Mo und Do, bis 9.3.2027"). `RepeatSheet` is a `BottomSheet` with a `RadioList` of the types, weekday chips for
  Wöchentlich (the start weekday is preselected, one day always stays), a `Stepper` for Alle n Tage, an "Endet am" row and a sunken summary line that
  turns into the problem in danger text. `SubtaskList` sits right under the title: rows of 44 with a square `Checkbox` (a bullet while the todo is
  being created), the title is edited in place, an x removes, "Sortieren" swaps the x for up and down arrows, the add row stays open for the next entry.
  `TodoBadges` (repeat icon, `SquareCheck` with "2/5", caption size) sits in the meta line of rows and the day popup, so rows keep their height.
  Calendar chips only get the repeat icon in the lane text color. The delete question of a repeating todo is an `AlertHost` dialog with three buttons.
- Watchlist (`src/components/watchlist`): `WatchSyncPanel` in the Allgemein tab. "Nächste Folge" is a plum box, "Automatisch aktualisieren" a
  `ListRow` with the sync state as subtitle and a `Switch`, then "Jetzt aktualisieren" (secondary) and "Ändern" (ghost). Without a link a sunken box
  offers "Mit Datenbank verknüpfen", which swaps the sheet content for `WatchLinkPanel` (back button, search field, `WatchLookupList`, confirm dialog).
  Synced episodes show a faint sync icon where manual ones have the trash.
- Geburtstage (`src/components/birthdays`): the person sheet has "Vorher erinnern" as a chip row (Standard, Aus, 3, 7, 14 Tage, the default is named
  below) and, for saved people, "Geschenkideen": rows with a square checkbox ("gekauft"), title, note and price, an external link button when there is a
  link. Tapping an idea opens `GiftIdeaForm` in place, bought ones are struck through at the end, "Gekaufte entfernen" sits in the section header.

## Uni (`src/components/uni`)

- Uni is plum (`tag-plum`), so it does not look like the green Haushalt, Schritte and Tischtennis widgets. Each course keeps its own tag color
  and abbreviation on a `UniCourseTile`.
- Heute widget (variant E of the Uni widget canvas): header with the headline ("3 Termine heute") and "Alle", the week label, then
  `UniWeekStrip` on a surface inset: Monday to Sunday as seven columns of the same height (126), weekday, date (today in an accent circle),
  up to three chips (exams first, then one chip per course and kind, then submissions; more are cut off, no "+n"). A date is filled in the
  course color, a submission is a dashed `warning-text` outline, an exam is `bg-ink`. Days before today are faded. Below `TodayUniNextRow`
  (course tile or a flag on `warning-soft` for submissions due today, title, place, the big time or day count with a countdown) and
  `UniWeekLegend`. The data comes from `uni/today` plus the dates of the week (`useUniEvents`), the logic lives in `utils/uniWeek.ts`.

## Vorlesungen (`src/components/lectures`, `src/screens/lectures`)

Canvas "Vorlesungen Modul" (link at the top). How many lectures of KiranfinStudy are still unread, by week, and the way back into reading.

- Vorlesungen is teal (`tag-teal`), icon `BookOpen`. The courses keep the color they have in Uni (`UniCourseTile`, `useCourseTones`).
- What counts: only reading in KiranfinStudy, there is no tick here. A lecture date that is over is open while its lecture is unread. One that Study has no summary for yet counts as open too. Subjects "Ohne Woche" only say "14 von 19 gelesen" and are not part of the big number. Without a reading state from the phone there is no number at all.
- `LectureSemesterStrip`: one column per week, one square per lecture date (16, radius 5), the calendar week below, the current week in an accent pill. A tap opens the week in the list below (on Heute the columns are not buttons). Each column is one element for screen readers ("Kalenderwoche 51, 4 von 6 offen").
- The states of a square differ in fill and outline, never only in color: open is filled with the course color, read is its soft tint, not in Study is a dashed outline, still to come is a plain line outline. `LectureLegend` names them on the page.
- Page: hero in teal (number, sentence, strip on a surface inset, legend, the button to continue), then "Nach Woche" (accordion, read weeks fold away behind one button) and "Ohne Woche" (progress bar in the course color). A tap on a lecture opens it in KiranfinStudy.
- What to continue: a started open lecture first, otherwise the oldest open one with a summary.
- Heute widget (board "HeuteBreit"): header with "11 offen, 1 Std 29 Min" (or "Alles gelesen") and "Alle", the strip on a surface inset without legend, and one surface row with course tile, title and "Weiterlesen, noch 6 Min" that opens Study directly. No row when nothing can be read, no widget when not connected, without a reading state or without a lecture date up to this week.

## Server (`src/components/server`, `src/screens/server`)

Redesign approved 2026-12-18, canvas "Server Modul UX Redesign" (plan `plans/server-ux-redesign.md`): https://claude.ai/artifact/Y8BZUSGFFP3Xa86t7LzVsq. One agent per server reports to the backend, the pages read one overview (`useServerOverview`, pushed over the live socket, polled every 2 min as a fallback and every 30 s without a socket) and mutations write their answers into it. The overview page is a list, every server has its own page (`ServerDetailScreen`, route `ServerDetail`, deep link `server/:serverId`), sheets do the rest.

**Overview (`ServerScreen`)**

- Header with one `+` (accent soft round) that opens `AddChoiceSheet` ("Was möchtest du hinzufügen?", rows Backend and Server). No floating button, no refresh button: pull to refresh does it, the live socket does the rest.
- `ServerStatusHero`: big count "5 / 5" of online backends (slow ones count as online), one sentence (`overviewSentence`) and the 30 day strip with the uptime. The box is `success-soft`, `warning-soft` when an agent is gone (backends are unknown) and `danger-soft` when a backend is offline. A gone agent is amber, never red: the backends are unknown, not down.
- `ServerRows`: one row per server with the colored tile (`ServerTag`, seven tag colors, up to three characters), name, "provider, place, n Backends", three `ProgressRing`s for CPU, RAM and disk (accent, warning from 65 percent, danger from 85 percent) or the pill "Agent weg" / "Wartet auf Agent", and a chevron: a tap opens the server page. Started connections wait below as `PendingRow` (dashed tile, "Wartet auf Verbindung, bis 14:20", link "Befehl" and an x "Verbindung abbrechen" that withdraws the command, the row vanishes at once).
- `NewFindsRow`: a slim accent soft line "2 neue Dienste auf kiranfin-2" with "Ansehen", only when some server has finds (`useAllFinds`). It opens that server's page.
- `BackendGroups`: one card per server with a sunken header (tile, name, "3 online", "1 offline" or "Agent weg", chevron) that folds the group, and one row per backend: dot, name, meta line, `CheckStrip` of the last 12 checks, uptime 24 h. The detail sheet shows 30 checks.
- Backend rows are `BackendRow`, also used on the server page. A row starts with a 36px sunken icon tile of the type (`kindMeta(kind).icon`: Globe for Webseite, Box for Minecraft, Plug for Port, SquareTerminal for Dienst) with the status dot on its top right corner (12px, 2px `surface` border, so it reads on the tile), then name and meta line, the check strip and the uptime.

**Server page (`ServerDetailScreen`)**

- Header: back, `ServerTag`, name, state line ("Online", "Agent weg seit 14:10", `serverStateLine`) and a pencil that opens `ServerFormSheet`.
- `AgentNotice`: amber, only while the agent is waiting or gone, with "Agent neu installieren". A gone agent is amber, never red: the backends are unknown, not down.
- One card: `UsageMeters` (CPU, RAM and disk as bars with absolute values, accent, warning from 65 percent, danger from 85) and `ServerChart` (CPU accent and RAM success on a fixed 0 to 100 axis, range chips 1 h, 24 h and 7 T).
- `DiscoveredList` "Neu gefunden": only rendered with finds, accent soft box, name first, one short meta line ("Port 3000, /api/health antwortet 200", no command), "Ignorieren" and "Hinzufügen". A find with a real name (`nameSource` is not "port") and a health route is added at once, anything else opens the backend form prefilled (`canAddDirectly`).
- Backends of this server (`BackendRow`) and a last row "Backend hinzufügen" (the server is fixed, the form shows no "Läuft auf" chips).
- `ServerFactsCard` "Über den Server" (rows without data are left out) and `AgentCard`: "om-agent 1.3.0", last seen, and the row "Agent neu installieren" ("Zum Aktualisieren oder wenn er hängt", "Neue Version verfügbar" when the bundled agent is newer).

**Sheets**

- `BackendDetailSheet`: server tag line, title, pencil and trash icon buttons (the trash asks first). A large status line (`backendStatusLine`: "Online", "Offline seit 14:02", "Pausiert") with the reason below, three inline stats without boxes, the check bars, the health URL, the switch "Regelmäßig prüfen" (pausing is the switch, there is no Pausieren button) and one button "Jetzt prüfen" with the result line under it ("Gerade geprüft: 200 OK in 41 ms"). No "Quelle" and no "Zuletzt online" row.
- `BackendFormSheet` (state in `useBackendForm`, pure helpers in `backendForm.ts`): "Läuft auf" chips, `CheckKindTiles` (2x2 tiles Webseite, Minecraft, Port, Dienst with icon, name and a one line hint, hidden while editing because the type is fixed), found services of that type as chips (a tap fills type, name and target), Name, `CheckTargetFields` (a URL, host plus port, or the name of a unit or container with a systemd/Docker `Segmented` under the Dienst tile), the automatic test when a valid target loses focus (result line per type, no "Testen" button), `BackendAdvanced` folded (website: "Gilt als online bei", "Zertifikat warnen" Aus/7/14/30 Tage, "Weiterleitungen folgen"; Minecraft: "Spielerzahl mitschreiben"; Dienst: "Warnen bei Neustarts pro Stunde"; Timeout for everything that waits for an answer) and one button ("Hinzufügen" or "Speichern").
- Status tone `warning` (amber, `StatusPill`/`statusToneColors`) is "online, but look at it": "Zertifikat läuft ab", "Voll", "Startet ständig neu". It counts like slow in the counts and the hero, is never red and the sentence under the hero says "braucht einen Blick". A Dienst that is up says "Läuft" instead of "Online".
- `BackendDetailSheet` per type (`KindDetails.tsx`, texts in `utils/serviceText.ts` and `utils/serviceDetails.ts`): the title line says "Minecraft auf oracle", three inline stats (Minecraft: Spieler, Uptime 24 h, Ping; Dienst: Uptime 24 h, Neustarts, RAM; Port: Uptime 24 h, 7 Tage, Verbindung), the chart (Minecraft: `players24h` as bars with "max. N", a failed check never shows there; others the check bars, units and containers only the state), rows of what the last check found (Version, MOTD, "Gerade online"; Zertifikat, Weiterleitung; Unit or Container, Art, Aktiv seit), the switch with its small line per type and "Jetzt prüfen". With the reason `agent_outdated` an amber box with the button "Agent neu installieren" sits above the rows.
- `ServerFormSheet` only edits: live tag preview, Name and Kürzel in one row, color swatches, Anbieter and Ort side by side (free text, nothing is specific to one provider), Adresse, "Speichern" and then "Server entfernen" as `danger-text` with one line of explanation. Removing goes back to the overview.
- `ServerEmptyState` (board "Server verbinden", approved 2026-12-17): no server means no header buttons and no subtitle, only an icon on a dot grid, "Noch kein Server", one sentence and the button "Neu verbinden". Started connections wait under "Angefangen" as `PendingRow` (with the x to cancel); with servers they sit below the server rows. There is no default server: a server exists when its agent reported.
- `ConnectSheet`, three steps with a three part bar and "Schritt 2 von 3, Befehl": `ConnectAddressStep` (fields "Name" and "IP oder Domain", the name follows the domain until edited, the line under the address says ok, "Adresse im Heimnetz" or a warning, an invalid address is red and blocks, an unknown domain turns the button into "Trotzdem weiter"), `ConnectCommandStep` ("Auf kiranfin ausführen", the command block with "Kopieren" and "Teilen", "Gültig bis 14:20, nur für kiranfin", "Neuer Befehl", then `ConnectStages` with the three rows and their times, an amber box when the server reported from another address, a red box with the reason and "Neuer Befehl" when the install failed, an amber box for an expired command, "Backends wählen" at the end) and `ConnectBackendsStep` (green box "kiranfin ist verbunden", the found HTTP backends ticked, "n Backends hinzufügen", "Eigene URL hinzufügen", "Später"). "Erneut verbinden" skips step 1, has no bar and ends with "Fertig". The sheet gets a new `key` for every opening, so each opening asks for a fresh command.
- "Agent neu installieren" (`ConnectSheet` with a server): no steps, no confirmation first, the sheet starts at the command ("Holt die neueste Version, Name, Farbe und Backends bleiben. Der alte Agent läuft weiter, bis der neue übernimmt.") and ends with "Fertig".
- `ConnectCommandStep` has a ghost button "Abbrechen" under the checklist while the stage is open, started or failed. On a new connection it withdraws the command, closes the sheet and the page says "Verbindung abgebrochen". When reinstalling it only closes (the running agent stays).
- `LiveDot` (pulsing green dot, still for "Bewegung reduzieren" and on a hidden screen) sits before the subtitle of the page header (`ScreenHeader` prop `live`) while the live socket is up.

## Benachrichtigungen (`src/notifications`)

Local reminders, canvas "Benachrichtigungen" (https://claude.ai/artifact/8R4ozvenXos9rJCHyrCj1w), variant B "Eigenes Symbol".

- Todos and household routines look different. Each type has a tone and its own small icon, drawn by Android in a colored circle:
  Todo is blue (`tinte`, round check), Haushalt is green (`success`, house). Colors come from `src/theme/palette.ts`, the table lives in `notificationKinds.ts`.
  The header reads "Todo · OwnManagement" / "Haushalt · OwnManagement", the body says when and who: "Heute 14:00 bis 15:30 · Uni", "1 Tag drüber · Du bist dran".
- Each type has its own Android channel ("Todos", "Haushalt"), so sound and vibration can be set per type. Birthdays, Watchlist and Health keep the default look and the channel "Fälligkeiten".
- Buttons work without opening the app: Todo has Erledigt, In 15 Min., Morgen. Haushalt has Erledigt, Heute Abend, In 1 Std. From 18:30 on a household reminder has only Erledigt and In 1 Std. (category `household-reminder-late`).
  The water reminder keeps "+250 ml" (opens the app) and "Später" (30 minutes).
- A household routine reminds at its due time and then every day at the same time until it is done, with the text of that day ("Heute fällig", "3 Tage drüber"). Seven days are planned ahead, the plan moves forward on every app start.
- Snoozes live in `useNotificationSnoozeStore` and are read by the builders, so a new plan keeps them.

## Homescreen widgets (`src/widgets`)

Android homescreen widgets, canvas "Android Homescreen Widgets" (https://claude.ai/artifact/TPoPALx5P4tpKcmjGtpHJF).

- One picker entry per module. The widget picks its layout (2x1, 2x2, 4x1, 4x2, 4x4) from the size the launcher gives it (`layout.ts`); a 2x4 uses the 2x2 layout with more rows.
- Same look as the Heute widgets: radius 24, module tag colors, `-text` colors on colored cards, lists on a surface inset.
  Colors come from `theme.ts` (`widgetColors` resolves the in-app tokens to hex), never hardcoded in a widget. Widgets follow the theme chosen in the app, not the system setting.
- Text is Figtree (bundled TTFs, set through the plugin `fonts` option). Icons are Lucide shapes as SVG strings (`icons.ts`).
- Widgets cannot count down, strike text through or animate. Bus und Bahn shows the departure clock as the big value and "in 6 Min" as the small line.
- The one exception is the time of day: `parts/Clock.tsx` places a live clock (Figtree Bold only) that the launcher keeps current to the minute, although the widget itself only redraws every half hour. It needs the library patch in `patches/` and the font plugin `plugins/withWidgetClockFont.js`. Wetter 4x1 shows it on the right.
- 2x1 layouts show content, not just a count: Einkauf the open items of the first market, Haushalt the most urgent routine with a done button.
- Pills, tag colors and status colors come from `parts/tones.ts` (`pillColors`), photos and covers from `parts/Photo.tsx` (a gray tile with an icon when there is no loadable link). A photo needs its real width to height ratio: the library squashes a picture to the size it is given, so `Photo` loads it at a covering size and clips it. Mensa photos are measured once (`photoRatios.ts`), covers use 2:3.
- Todos calendar (three rows and more): 2, 3 or 4 weeks, one more week for every 95dp of height (`weeksThatFit`), so 5x3 shows 2, 5x4 3 and 5x5 4 weeks.
- Drawing (`paint.ts`, `widgetTaskHandler.tsx`): draw first, load second, as in TTRTracker. Every system event (added, update, resize, tap) draws at once from what is saved (or the loading card), with the task's `renderWidget` and the size of the event; a resize stops there, added and update then load fresh data. Redraws from the app or after a load (`updates.ts`) read the size of each placed widget when they draw and skip a widget whose content did not change (it would flicker).
- A widget reads the same cache the app fills: use the app's query keys, or `readNewest` with a key prefix when screens ask with other parameters (weather hours), so the widget has data as soon as the app showed it once.
- Blocks pass their styles through `parts/style.ts` (`cleanStyle`): the library reads style keys with `in`, so an undefined `paddingHorizontal` would reset the padding to 0.
- Tap targets are at least 40dp; the whole widget opens its module, buttons and checks do their own thing.
- Uni (plum, variant 3 "Woche" of the Uni widget canvas): 2x1 the headline and the weekdays as circles with a dot per date, submission or exam,
  4x1 weekday, date and dots, 2x2 the dots and what comes next on an inset (big value plus a line without countdown), 4x2 the week with chips
  on an inset, 4x4 the week plus a list (time, course tile, title, round check for submissions, `TICK_UNI_DEADLINE`). Widgets cannot draw dashes,
  so a submission chip has a solid warning outline. Without a calendar link it points to "Uni einrichten".
- Schritte (green) has no buttons, a tap opens the Schritte screen: 2x1 the number, 4x1 number and bar, 2x2 ring and number, 4x2 number and the week as bars, 4x4 ring, stats, week and streak.
  It reads today's steps from Health Connect in the widget task when background reading was granted, otherwise it shows the number the app synced with "Stand 9:12" (and "App öffnen" in 4x1 once it is older than 30 minutes).
- Schlaf ("Nacht" blue, `night` and `nightT` of the widget colors) has no buttons, a tap opens the Schlaf page: 2x1 duration and caption, 4x1 duration, goal gap and bar, 2x2 duration, bar and times, 4x2 duration with percent and the week as bars, 4x4 duration, bar, times, awake time, week with average and the rhythm.
  The widget cannot read the usage log, so it shows the newest night the app saved. While the night of today is not worked out yet the caption says "Nacht auf Montag". Before the first start of Schlaf it says to set it up in the app.
- Building a widget: data and wording in `models/` (pure, tested), the layout in `<Name>Widget.tsx` as plain functions without hooks, registered in `registry.ts` and in the `react-native-android-widget` plugin in `app.json`.
  Check every size by placing the widget on the home screen and resizing it.

## Animation

- Keep it subtle: things fade or grow in when they appear, loops are slow and small. Every animation checks `useReducedMotion()`.
- All motion uses `src/theme/motion.ts`: `duration` (fast 150, base 220, slow 360, page 320 ms), `easing` (standard for arrivals, exit for leaving) and the one `spring`. No other numbers in components.
- Everything that moves or loops runs in Reanimated on the UI thread (`useSharedValue`, `useAnimatedStyle`, `useLoopValue` for looping values). `Animated` from `react-native` is only for old code that is not touched. Reanimated components get colors and sizes through `style`, put `className` on a plain `View` inside. The static flag `ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS` is set in `package.json`. Worklets never read stores or call plain functions, they go through `runOnJS` (a toast that read its store inside the animation callback crashed the first preview build at start).
- Looping animations pause while their screen is not focused (`useScreenFocused`). The loader (`LoadingIndicator`), `Skeleton` blocks (one shared pulse per `SkeletonRows`), `LiveDot` and the weather icons follow this.
- Stacks change screens with the platform's own animation (`navigation/stackOptions.ts`, every stack uses it; a custom `slide_from_right` was tried in 0.25.0 and dropped). Heavy parts of a screen (long lists, charts, widgets from the fifth, the tiles of Wetter) mount after the screen change, and entrance animations of what is there from the start (the Wetter curve and week bars) wait for it too: `useAfterTransition()` is false until the transition ended (or a fallback of `duration.page`), reserve the same height until then. New screens with a lot below the fold use it.
- Sheets and dialogs start their slide or fade together with their window, never on its `onShow` event (it comes a few frames late on Android and made every sheet and the day popup feel slow).
- A screen that shows the same data as a Heute widget under another query key opens with that data as `placeholderData` (`utils/cachedPlaceholder.ts`, `freshestCachedData`), so it never starts with a loader: Wetter (72 hours, Heute has 24) and Bus und Bahn (exact position, Heute has a rounded one).
- Press feedback: `PressableScale`. Checking a box pops it (`useCheckPop`, 1.15 then spring back).
- Haptics (`utils/haptics.ts`, follows the system setting, no own switch of its own): `tick` when a pager or sheet snaps, `light` when something is completed (todo, Haushalt routine, Einkauf tick, episode watched), `medium` when something is deleted or a list is cleared, `error` when a change is rolled back (also in `optimisticChange`).
- Deleting a single row (todo, routine, Watchlist entry, Geburtstag, Notiz, Einkauf item) never asks: the row leaves at once, a toast "… gelöscht" with "Rückgängig" stays 5 s and the request runs after that window (`utils/deleteWithUndo`, `store/undoableDeletion.store.ts`). Alerts stay for deleting many things or something with consequences (Liste leeren, Mahlzeit leeren, Server entfernen, Konto, a repeating todo asks "Nur diesen Termin" or "Ganze Serie").
- Heute widgets with an add form (Haushalt, Notizen, Watchlist, Geburtstage) open it on a long press (`TodayWidget` `onCreate`, medium haptic, also an accessibility action). The tap is unchanged. Heute shows one "Stand von …, nicht aktualisiert" line when any shown query failed to refresh (`useStaleQueries`).
- Filters and tabs of Todos (lane, view), Uni (tab), Watchlist (media, view) and Schritte (range) are kept until the app closes (`useRememberedState`). Closing the todo sheet that was opened from the day popup brings the popup back.
- Weather: `components/weather/AnimatedWeatherIcon` for the big icons. Icons in lists stay static.

## Language

All visible text is German, "du", sentence case, no exclamation marks, dates in words ("Mi, 9. Dez.").
Lane names Haupt, Side, Uni stay as they are.

## Decisions to keep

These were decided on purpose, do not change them without asking:

- Todos: calendar variant A, fixed row height, entries are cut off, no "+n".
- Module: modules that are not available yet stay in the same two column grid under "Bald verfügbar",
  at opacity 0.5 with a "Bald" pill. Not a list.
- Module edit mode: the button next to the title (arrows, then a check) swaps the grid for `ModuleEditList`, one row per module
  with up and down buttons and a "anzeigen" switch. Hidden modules are dimmed in the list and missing in the grid. Same pattern as
  the reorder list on Heute. Order and visibility live in `moduleLayout.store`.
- Watchlist: no tab switcher at the top. "Weiter schauen", "Demnächst" and the library are sections on one page,
  filtered by media chips.
- Einkauf: no Fab. Every market is its own section with an "Eintrag hinzufügen" row at the bottom, text is edited
  right in the row (Notion style). Checkboxes there are rounded squares, not circles.
- Einkauf section header: a pencil (opens "Märkte" with that market in edit mode) sits left of the trash (clears the market).
- Heute: variant E "Farbige Widgets" (colored widgets, not the fold list of variant D). Bus und Bahn takes the full width when nobody has a birthday,
  Mensa and Nachrichten always show images.
- Before larger UI changes, make a mockup first and get it approved.

## Schlaf

- Schlaf has its own tag pair "Nacht" (`tag-night`, `tag-night-text`: muted night blue, light `#E2E4F0` / `#353D6E`, dark `#1D2033` / `#B4BCEB`). It is used for `IconTile` (`tone="night"`), the Heute tile (`TodayWidget` tone `night`) and the bars and calendar of the Schlaf page. It is not a `TagTone`, so widgets on the homescreen do not know it.
- Nights are tinted by their length against the goal: good (90 % and more) night blue, fair (75 % and more) amber, short red. The week view draws floating bars from bedtime to wake time (20:00 to 11:00), the month a calendar like Schritte.
- Nacht shows one quiet card "Vergleich mit der Uhr" (or "mit dem Handy" after a correction) when the phone's own estimate is kept next to the night: one line that says both agree, or names both times when they are 30 minutes or more apart. No question, no button. The settings have the row "Verlauf aus Health Connect holen" (last 30 days) and the row "Samsung Health Datei einlesen" (file picker, last year, with a caption that tells where the export is and to unzip it first).
- Estimates are silent: an unsure night only gets a quiet line of text, never a question or a button, and no notification exists for sleep.
