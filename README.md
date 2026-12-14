# Deemona QA – frontend

The dashboard for Deemona QA: one HTML page plus a tiny Node server (`server.mjs`, no packages to install).
It serves the page and passes `/api/*`, `/auth/*` and `/report/*` on to the backend ([deemona-qa-backend](../deemona-qa-backend)).
The browser only talks to this site, so the sign-in cookie stays on this address and the backend's security rules stay as they are.

## Run on your computer
1. Start the backend (see its README) on port 4100.
2. In the **backend** `.env` set `QA_PUBLIC_URL=http://localhost:4200` (so it accepts requests from this site).
3. Here: `QA_BACKEND_URL=http://localhost:4100 npm start` (PowerShell: `$env:QA_BACKEND_URL="http://localhost:4100"; npm start`).
4. Open http://localhost:4200.

## Deploy (for example on Render, as a Web Service)
- Build command: none. Start command: `npm start`.
- Environment: `QA_BACKEND_URL` = the backend's address, for example `https://qa-api.example.com`.
- On the **backend**, set `QA_PUBLIC_URL` to **this site's** address (for example `https://qa.example.com`) and add the backend's own host name to `QA_ALLOWED_HOSTS`.

## Files
- `index.html` – the whole dashboard.
- `server.mjs` – serves the page, forwards `/api/*`, `/auth/*` and `/report/*`, answers `/healthz`.

The page and the backend change together (new features add new `/api` routes), so deploy both when you update.
