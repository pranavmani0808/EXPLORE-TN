# ExploreTN

A map-first travel and trail discovery platform for Tamil Nadu: places across all 38 districts, curated trails (Arupadai Veedu, Pancha Bhoota Stalam, Western Ghats, coastal heritage), a route explorer, an AI trip planner, events, and community features.

Production: https://explore-tn-ochre.vercel.app

## Related repositories

| Repo | What it is |
| --- | --- |
| **EXPLORE-TN** (this repo) | Public website, its `/admin` and `/ops` consoles, and the Python API |
| [Explore-tn-Admin](https://github.com/pranavmani0808/Explore-tn-Admin) | Standalone staff operations app (Vite + React Router) |
| [Explore-tn-Event](https://github.com/pranavmani0808/Explore-tn-Event) | Events and festivals app: booking, seats, live check-in |

All three share one Supabase project.

## Tech stack

- **Frontend:** TanStack Start (React 19, TanStack Router, SSR via Nitro), Tailwind CSS 4, Radix UI, GSAP, Framer Motion
- **Maps:** Leaflet and Google Maps (Mapbox token optional)
- **Data and auth:** Supabase (Postgres, Auth, Row Level Security)
- **Python API:** FastAPI in `backend/`, deployed separately on Render
- **Tests:** Playwright (`tests/`) and pytest (`backend/tests/`)

## Project structure

```
src/
  routes/          File-based routes (pages and /api/v1/* server handlers)
  components/      UI components (site/, admin/, ui/ ...)
  lib/             Data access, planner engine, routing, security, Supabase clients
  data/            Static place and adventure data
  server.ts        SSR entry; also serves /healthz and the TypeScript /api/v1 endpoints
backend/
  app/             FastAPI app: api/v1 routers, services, AI planner, core
  tests/           pytest suite
  scripts/         Place-database maintenance scripts
supabase/
  schema.sql, seed*.sql, migrations/
tests/             Playwright end-to-end specs
docs/              Admin bug tracker, test plans and QA audit reports
scripts/           One-off data, image and QA scripts
```

## Getting started

Requirements: Node 22+, npm, and Python 3.11+ for the backend.

```bash
npm install
cp .env.example .env      # then fill in the values
npm run dev
```

### Backend (optional)

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.app.main:app --reload --port 8000
```

Point the frontend at it with `VITE_API_URL=http://localhost:8000`. If `VITE_API_URL` is unset, the frontend calls `/api/v1` on its own origin, which `src/server.ts` serves.

## Environment variables

See `.env.example` for the full list. The main ones:

| Variable | Used for |
| --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Browser Supabase client |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_JWKS_URL` | Server-side Supabase and session checks |
| `SUPABASE_SECRET_KEY` | Server only: user sync, admin checks, place creation. Never prefix with `VITE_` |
| `VITE_GOOGLE_MAPS_API_KEY`, `VITE_MAPBOX_TOKEN` | Maps |
| `EXPLORETN_ADMIN_SIGNING_KEY`, `EXPLORETN_SECURITY_SECRET` | Security layer keys (the app fails closed without them) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Optional rate-limit store; falls back to in-memory |
| `VITE_API_URL` | Optional Python API base URL |

Never commit `.env`; it is gitignored.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (writes `.vercel/output`) |
| `npm run preview` | Preview the production build |
| `npm run lint` / `npm run format` | ESLint / Prettier |
| `npm run typecheck` | TypeScript check |
| `npm test` | Playwright tests |
| `pytest backend/tests` | Backend tests |

## Deployment

- **Website:** pushing to `main` deploys to Vercel. The build uses Nitro's `vercel` preset, which writes `.vercel/output` (Vercel Build Output API). Deployment settings such as security headers live in the `nitro` section of `vite.config.ts`, not in `vercel.json`.
- **Python API:** deployed to Render from `render.yaml` (`explore-tn-backend`).
- **Database:** apply `supabase/migrations/` to the Supabase project.
