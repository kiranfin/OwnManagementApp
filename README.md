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

### Tests

```bash
npm test           # unit and component tests (jest-expo + React Native Testing Library)
npm run typecheck
npm run lint       # ESLint, zero warnings allowed
```

GitHub Actions runs all three on every push to `main` and `dev` and on pull requests (`.github/workflows/ci.yml`).

### Backend switch (dev builds only)

In a dev build (`__DEV__`), the login screen and Settings show a "Backend (nur Dev)" switch between the hosted server and the backend on your local PC. The URL of the selected backend is editable and stored on the device. Defaults come from `EXPO_PUBLIC_SERVER_API_URL` (falls back to `EXPO_PUBLIC_API_URL`) and `EXPO_PUBLIC_LOCAL_API_URL`. The local PC address is detected automatically from the Metro bundle URL (port 3000); it is not available in tunnel mode, then enter your LAN IP manually, e.g. `http://192.168.0.10:3000/api`. Clearing the URL field restores the default. Each backend keeps its own login session. Preview/production builds always use the server.

### Android homescreen widgets

Widgets for Heute, Todos, Einkauf, Wetter, Bus und Bahn, Haushalt, Geburtstage, Kantine, Watchlist and Notizen (more follow) use `react-native-android-widget`, a native module, so they need a new dev build (`npm run android` or an EAS build) after every change of the widget list in `app.json` or of the library patch in `patches/`. They do not run in Expo Go.

## Push for the shared household (Android)

Two people in one household get push messages when the other one adds items, completes a routine or hands a routine over (backend 0.4.0 sends them). The switch is in Einstellungen, Benachrichtigungen, "Geteilter Haushalt". Set up once, by hand:

1. Create a Firebase project with the Android apps `com.ownmanagement.app` and `com.ownmanagement.app.dev` and download `google-services.json` into the project root (or give it to EAS as the file variable `GOOGLE_SERVICES_JSON`). `app.config.js` picks it up when it exists. Without it the app cannot get a push token.
2. Upload the FCM V1 service account key of that project to EAS: `eas credentials`, Android, "Google Service Account Key for Push Notifications (FCM V1)".
3. Build a new dev build (`npm run android` or an EAS build). A push token can only be had on a real build, not in Expo Go.

Until that is done the app logs "Push konnte nicht eingerichtet werden" and everything else works as before.
Add them from the widget picker of the launcher. Einstellungen, "Widgets" (Android) shows a log of what the widgets did and redraws them all. In a dev build it also shows every widget in all five sizes with real data, so the layouts can be checked without placing them on the home screen.

## MVP Screens

- Login/Register
- Today dashboard
- Todos
- Household tasks
- Notes with Markdown content
- Shopping lists
- Settings
