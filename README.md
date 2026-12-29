# OwnManagementApp

React Native app for the OwnManagement MVP.

This app is intentionally isolated in its own folder `OwnManagementApp` so it can later become its own `OwnManagementApp` repository.

## Local Development

```bash
copy .env.example .env
npm install
npm start
```

Set `EXPO_PUBLIC_API_URL` in `.env` when the backend is not reachable at `http://localhost:3000/api`.

## Your own server

The app needs the OwnManagement backend, which everyone hosts for themselves (repository `OwnManagementBackend`). No address and no key is part of the source or of the released builds:

- A released APK or installer asks once for the address of your server ("Server verbinden"), over `https`. Change it later under Einstellungen or with "Anderer Server" on the login screen.
- A build of your own can carry the address: set `EXPO_PUBLIC_SERVER_API_URL=https://server.example.com/api`, then the app never asks.
- Clash of Clans and Tischtennis are set up in the `.env` of the backend, not in the app.
- Registration is closed on the server by default, see the backend README.

### Windows app

The web build of the app in its own window (Tauri), with a sidebar, search, dialogs and a side panel. Every module page and the settings are laid out for a wide window. Needs Rust, the MSVC build tools and WebView2 (part of Windows 11).

```bash
npm run desktop:dev     # the window on the Metro dev server, reloads on changes
npm run desktop:build   # web export plus program in src-tauri/target/release
```

- Tokens and settings are encrypted with Windows DPAPI, one file each in `%APPDATA%\com.ownmanagement.desktop\secrets`.
- Requests are sent by Rust, so no backend needs CORS. `src-tauri/capabilities/main.json` allows every `https` server, because each user has their own, and `localhost`. The dev backend switch cannot reach the PC by its LAN address, use `http://localhost:3000/api`.
- Settings, Windows: start with Windows (hidden), keep running after closing (on by default, the icon beside the clock opens or ends the app), quick entry with Strg Umschalt Leertaste (off by default). A dev build registered for autostart only works while the dev server runs.
- Settings, Benachrichtigungen: "Erinnerungen auf diesem PC" (off by default) shows the reminders as Windows notifications while the app runs. Push messages of the household do not reach the PC.
- Shortcuts: Strg K search, Strg N new todo, Strg Umschalt N new note, Strg 1 to 4 pages, Strg Komma settings, Strg B sidebar, F5 or Strg R reload, Alt Links back.
- Only the built program registers `ownmanagement://`.
- Widgets, Health Connect, sleep, the toothbrush and the barcode scan are not available.

#### Installer and updates

The release on `main` builds `OwnManagement_<version>_x64-setup.exe` after the APK, signs it, attaches it to the GitHub release and uploads it to your server (each step only when its secrets exist). It installs for the current user without admin rights. There is no paid code signing certificate, so Windows SmartScreen warns at the first start ("Weitere Informationen", "Trotzdem ausführen"). From then on the app looks for updates at the start and every 6 hours and installs them from Settings, Windows.

Once, before the first release:

1. Create the updater key: `npx tauri signer generate -w $HOME\.tauri\ownmanagement.key` (choose a password).
2. Put the content of `ownmanagement.key.pub` into `plugins.updater.pubkey` of `src-tauri/tauri.conf.json` and commit it.
3. Add the repository secrets `TAURI_SIGNING_PRIVATE_KEY` (content of the key file), `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`, `DESKTOP_RELEASE_TOKEN` (at least 32 random characters) and `DESKTOP_UPLOAD_URL` (`https://server.example.com/api`).
4. On the server set the same `DESKTOP_RELEASE_TOKEN` and let the reverse proxy take uploads of 100 MB.
5. Keep a backup of the key and its password. Without them no update can ever be signed again, every PC would need a new install by hand.

### Web (local testing only)

`npm run web` runs the same build in a plain browser. There the tokens are unencrypted in `localStorage` and only a backend that allows the page's address (CORS) is reachable, which the hosted backends do not. What the web bundle leaves out or replaces is set in `metro.config.js`.

### Tests

```bash
npm test           # unit and component tests (jest-expo + React Native Testing Library)
npm run typecheck
npm run lint       # ESLint, zero warnings allowed
```

GitHub Actions runs all three on every push to `main` and `dev` and on pull requests (`.github/workflows/ci.yml`).

### Releases

Every push or merge to `main` builds an Android APK and publishes it as a GitHub release (`.github/workflows/release.yml`). The tag is the version of `app.json` (`v0.28.4`); a second push with the same version gets `v0.28.4-2`. Versions below 1.0.0 are marked as pre-releases. The APK is built for arm64 phones only.

The Android build needs no secrets. A fork gets its own releases without any setup; only the Windows updates need the secrets above (and a key of their own in `tauri.conf.json`).

The APK is signed with the debug key of the Expo template, the same one local builds use, so it installs over a local build. The Android version code comes from the version (`app.config.js`, 0.28.4 is 28004). An `android/` folder from before that keeps its old, lower code until `npx expo prebuild --platform android` runs again.

### Backend switch (dev builds only)

In a dev build (`__DEV__`), the login screen and Settings show a "Backend (nur Dev)" switch between the hosted server and the backend on your local PC. The URL of the selected backend is editable and stored on the device. Defaults come from `EXPO_PUBLIC_SERVER_API_URL` (falls back to `EXPO_PUBLIC_API_URL`) and `EXPO_PUBLIC_LOCAL_API_URL`. The local PC address is detected automatically from the Metro bundle URL (port 3000); it is not available in tunnel mode, then enter your LAN IP manually, e.g. `http://192.168.0.10:3000/api`. Clearing the URL field restores the default. Each backend keeps its own login session. Preview/production builds always use the server: the built in address, or the one entered on "Server verbinden".

### Android homescreen widgets

Widgets for Heute, Todos, Einkauf, Wetter, Bus und Bahn, Haushalt, Geburtstage, Kantine, Watchlist, Notizen, Health, Wasser, Schritte and Schlaf (more follow) use `react-native-android-widget`, a native module, so they need a new dev build (`npm run android` or an EAS build) after every change of the widget list in `app.json` or of the library patch in `patches/`. They do not run in Expo Go.

### Launcher shortcuts (Android)

Long press on the app icon shows "Neues Todo", "Wasser +250 ml" and "Einkauf". They come from the config plugin `plugins/withAppShortcuts.js` (no new dependency), so a new native build is needed after changing them. Each one opens a deep link (`todos?create=1`, `health/wasser?add=250`, `einkauf?create=1`) in the scheme of the build, so the development variant opens itself. The water link logs one glass and shows an undo toast.

## Push for the shared household (Android)

Two people in one household get push messages when the other one adds items, completes a routine or hands a routine over (backend 0.4.0 sends them). The switch is in Einstellungen, Benachrichtigungen, "Geteilter Haushalt". Set up once, by hand:

1. Create a Firebase project with the Android apps `com.ownmanagement.app` and `com.ownmanagement.app.dev` and download `google-services.json` into the project root (or give it to EAS as the file variable `GOOGLE_SERVICES_JSON`). `app.config.js` picks it up when it exists. Without it the app cannot get a push token.
2. Upload the FCM V1 service account key of that project to EAS: `eas credentials`, Android, "Google Service Account Key for Push Notifications (FCM V1)".
3. Build a new dev build (`npm run android` or an EAS build). A push token can only be had on a real build, not in Expo Go.

Until that is done the app logs "Push konnte nicht eingerichtet werden" and everything else works as before.
Add them from the widget picker of the launcher. Widgets log what they do to the console (`[widget]` lines) and to a short log on the device; there is no screen for it.

## Health

Calories, water, weight and goals (backend 0.5.0, `/api/nutrition`). Everything stays private to the account. Food data comes from the backend (own foods, basic foods, Open Food Facts).

New native parts, so a new dev build is needed after pulling this (`npm run android` or an EAS build):

- `expo-camera` for the barcode scanner. The camera permission text is set in `app.json`.
- `react-native-health-connect` reads steps, active kcal and weights from Health Connect (Android only, switched on in Health, Ziele). It needs `minSdkVersion` 26, which `expo-build-properties` sets in `app.json`. For a release on Google Play the Health Connect data access must be declared in the Play Console (read only: steps, active calories, weight).
- The Health, Wasser, Schritte and Schlaf widgets are new entries of the widget list.
- Steps (app 0.13.0, backend 0.6.0) add the permission `READ_HEALTH_DATA_IN_BACKGROUND`, so the Schritte widget can read the steps while the app is closed. It is asked for together with the other Health Connect permissions where Health Connect supports it; without it the widget shows the number of the last app sync. A new dev build is needed, and the background access must be declared in the Play Console as well.

The water reminder has a "+250 ml" button: it opens the app, which adds the glass. Reminders are local notifications for today and tomorrow and are planned again whenever the app opens or the diary changes.

### Zähneputzen

Health has a page for brushing: from an Oral-B iO over Bluetooth, or typed in (backend 0.20.0, `/api/nutrition/brushing`). It shows times, duration, pressure and the streak; the goal for duration and times per day is set under "Bürste und Ziel".

- Connecting needs Android 12 or newer and a new dev build (`modules/toothbrush`). The app asks for "Geräte in der Nähe" and never for the location. Older phones and iOS have the typed entries only.
- The app reads the brush when it is opened or comes back (at most every 10 minutes) and with "Jetzt abholen". The brush has to be reachable then: switch it on for a moment if it is not found.
- The protocol is unofficial ([notes](https://github.com/thomasgregg/oralb-ha/blob/main/docs/protocol.md)). The app writes two things to the brush, the fixed key that opens the stored sessions and the choice of one, and nothing else. The Oral-B app can stay installed.

## Clash of Clans and Tischtennis

Both modules show a small part of the user's own apps (CoC Tracker, MyTTR Tracker), a button in the header opens the full app. The app asks its own backend (`/api/coc`, `/api/tischtennis`), which passes the requests on. Addresses and the CoC key are set in the `.env` of the backend (backend 0.22.1); without them the screens say that the module is not set up.

## Uni

The Uni module reads two personal calendar links through the backend: C@MPUS (timetable and exams) and ILIAS (submissions). Nothing is read on the phone.

1. In C@MPUS create the personal iCal link of your timetable, in ILIAS the one of your calendar (Kalender, Abonnieren).
2. Open Module, Uni, then Uni einrichten, and paste each link in its field. The links work like passwords: the app never shows them whole and the server keeps them.
3. Assign the ILIAS objects to your courses in "ILIAS zuordnen". Submissions are todos in the Uni lane, they show up in Todos, the calendar and Heute.

Needs backend 0.9.2 or newer. Push messages (new submission, sync problem) use the Android channel "Uni".

## MVP Screens

- Login/Register
- Today dashboard
- Todos
- Household tasks
- Notes with Markdown content
- Shopping lists
- Health (calories, water, weight, goals)
- Uni (timetable, submissions, exams)
- Settings
