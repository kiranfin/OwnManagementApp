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

## MVP Screens

- Login/Register
- Today dashboard
- Todos
- Household tasks
- Notes with Markdown content
- Shopping lists
- Settings
