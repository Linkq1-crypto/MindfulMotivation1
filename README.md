# MotivaMe 2.0

A private daily space for intentions, goals, reflection and a guided breathing break. Italian-language responsive web app; React, Express, SQLite and a PWA shell.

## Run locally

Requires **Node.js 24+** and npm.

```sh
npm ci
npm run check
npm test
npm run build
COOKIE_SECURE=0 npm start
```

Open http://localhost:5000. On Windows PowerShell use `$env:COOKIE_SECURE="0"; npm start`. For development with hot reload, start `npm run dev` (API port 5000) and `npm run dev:web` (Vite) in two terminals.

## Features
- Username/password registration, login and logout with hashed credentials and expiring HttpOnly cookies.
- Persisted private goals with edit, completion and deletion; daily and weekly views.
- A private diary with daily mood and reflection, edit and delete.
- Original daily reflections and favorites.
- Configurable breathing timer; optional device-generated voice guidance, no simulated or missing audio files.
- Theme preference, data export and password-confirmed account deletion.
- PWA shell and guest breathing mode available offline after an initial successful visit. Private API responses are never cached; personal edits require a connection.
- Optional reminder while the application is open (not background push).

## Production
Deploy a **single persistent instance** with Node 24, HTTPS and a durable writeable volume for `DB_PATH`. SQLite WAL requires local filesystem semantics. Set `PORT` to the platform port; leave secure cookies enabled. Do not mount the database directory as a static asset. Schedule SQLite-aware backups, protect backup access, test restore, configure infrastructure-level throttling, HTTPS/HSTS and monitoring. The application does not implement email recovery, end-to-end encryption, background notifications or subscription payments. The built-in authentication limiter is process-local; use an external edge limit before a public launch. No claim of regulatory compliance is made.

The previous version used an in-memory demo and did not store lasting user data. This version creates a new SQLite database. The legacy placeholder audio catalog and simulated sync endpoint are intentionally replaced by functional breathing and offline shell features.

## Tests

```sh
npm run check
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm audit
```

Playwright also accepts `CHROMIUM_PATH=/path/to/chromium`. Tests use an in-memory isolated database.
