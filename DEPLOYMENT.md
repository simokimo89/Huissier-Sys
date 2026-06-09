# Deployment (GitHub + CI)

This repo is a **monorepo**:
- Frontend: Vite/React (root)
- Backend: Express/Knex (server)

## 1) Required environment variables

### Root `.env.example`
Used by Vite build/runtime and by backend when provided to the server process.

### Server `.env.example`
Used by the backend.

Important vars:
- `PORT`
- `CORS_ORIGIN`
- Production DB:
  - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`

## 2) GitHub Actions

A CI workflow was added:
- `.github/workflows/ci.yml`

What it does:
- Installs + builds frontend
- Installs backend deps
- Runs migrations/seeds with SQLite best-effort (since dev uses `./data/huissier.db`)
- Runs a small backend smoke step

## 3) Typical manual run (local)

Frontend:
- `npm ci`
- `npm run dev`

Backend:
- `cd server`
- `npm ci`
- `npm run migrate`
- `npm run seed`
- `npm start`

## 4) Production deployment notes
- The backend production knex config uses **Postgres**.
- The frontend must be configured with `VITE_API_URL` so it points to the backend base URL.
- For deployed environments, set:
  - `CORS_ORIGIN` to your frontend URL (or a comma-separated list).

