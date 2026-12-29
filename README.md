# Bill Splitter

Split shared bills fairly, item by item, and settle up with UPI.

Enter a bill manually or scan a photo of it, tick who had what, and see exactly what each friend
owes the person who paid. Taxes, service charges, tips, and discounts can be split by item cost or
equally. All amounts are calculated in paise, so every split adds up to the bill exactly.

**Live:** https://bill-splitter-zeta-plum.vercel.app (the free API sleeps when idle, so the first
request can take about a minute)

> **Status:** in development. Splitting, bill scanning (Gemini through the API, with an offline
> Tesseract fallback), and UPI settle-up (per-friend payment QR codes and manually marked payments)
> work without an account. Optional accounts (email + password) save your name and UPI ID. Groups
> and split requests that friends pay from their own phones are next.

## Repository layout

```
Bill splitter/
├── docs/                  Project scope, calculation rules, and roadmap
├── frontend/              React + TypeScript web app (see frontend/README.md)
├── backend/               FastAPI service (see backend/README.md)
└── .github/workflows/     CI: typecheck, lint, format, test, build
```

## Quick start

```bash
# Terminal 1: the web app
cd frontend
npm install
npm run dev

# Terminal 2 (optional: AI bill scanning and accounts, needs PostgreSQL)
cd backend
uv sync
cp .env.example .env   # add GEMINI_API_KEY, DATABASE_URL, JWT_SECRET
uv run alembic upgrade head
uv run fastapi dev src/bill_splitter_api/main.py
```

## Deployment

| Part     | Host   | Config                                                  |
| -------- | ------ | ------------------------------------------------------- |
| Frontend | Vercel | `frontend/vercel.json` (root directory `frontend`)      |
| API      | Render | `render.yaml` + `backend/Dockerfile` (free web service) |
| Database | Neon   | Free Postgres, same region as the API (Singapore)       |

Vercel forwards `/api/*` to the Render service, so the browser sees one origin and the login
cookies work without CORS. The API container runs `alembic upgrade head` before it starts.
Render needs `DATABASE_URL` (Neon's connection string, used as is) and `GEMINI_API_KEY`; a
Blueprint deploy generates `JWT_SECRET`, but a service created by hand must add it too
(`python -c "import secrets; print(secrets.token_hex(32))"`). On the free plan the API sleeps
after 15 idle minutes, so the first request afterwards can take about a minute.

## Documentation

- [Project overview](docs/PROJECT_OVERVIEW.md): goals, scope, calculation rules, UPI limits,
  and delivery phases.
- [UI design brief](docs/UI_DESIGN_BRIEF.md): screens, states, components, and design handoff
  checklist for the UI redesign.
- [Frontend README](frontend/README.md): scripts, structure, and conventions.
- [Backend README](backend/README.md): setup (PostgreSQL, migrations), endpoints, and checks.

## Tech stack

| Area     | Choice                                                                  |
| -------- | ----------------------------------------------------------------------- |
| Frontend | React 19, TypeScript (strict), Vite, CSS Modules                        |
| Testing  | Vitest, React Testing Library, user-event                               |
| Quality  | ESLint (typed rules), Prettier, Husky, lint-staged, commitlint, CI      |
| Backend  | FastAPI, Pydantic, uv, Gemini (bill reading); pytest, ruff, mypy        |
| Data     | PostgreSQL, SQLAlchemy 2 (async, asyncpg), Alembic migrations           |
| Auth     | Argon2 password hashing, JWT access + rotating refresh httpOnly cookies |
