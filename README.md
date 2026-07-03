# OwnManagementApp

React Native app for the OwnManagement MVP.

This app is intentionally isolated under `apps/OwnManagementApp` so it can later become its own `OwnManagementApp` repository.

## Local Development

```bash
copy .env.example .env
pnpm --filter @own-management/mobile start
```

Set `EXPO_PUBLIC_API_URL` in `.env` when the backend is not reachable at `http://localhost:3000/api`.

## MVP Screens

- Login/Register
- Today dashboard
- Todos
- Household tasks
- Notes with Markdown content
- Shopping lists
- Settings
