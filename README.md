# Bill Splitter

Split shared bills fairly, item by item, and settle up with UPI.

Enter a bill manually or scan a photo of it, tick who had what, and see exactly what each friend
owes the person who paid. Taxes, service charges, tips, and discounts can be split by item cost or
equally. All amounts are calculated in paise, so every split adds up to the bill exactly.

> **Status:** in development. Splitting, bill scanning (Gemini through the API, with an offline
> Tesseract fallback), and UPI settle-up (per-friend payment QR codes and manually marked payments)
> work. Accounts, groups, and split requests that friends pay from their own phones are planned.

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

# Terminal 2 (optional, for AI bill scanning)
cd backend
uv sync
cp .env.example .env   # add GEMINI_API_KEY
uv run fastapi dev src/bill_splitter_api/main.py
```

## Documentation

- [Project overview](docs/PROJECT_OVERVIEW.md): goals, scope, calculation rules, UPI limits,
  and delivery phases.
- [UI design brief](docs/UI_DESIGN_BRIEF.md): screens, states, components, and design handoff
  checklist for the UI redesign.
- [Frontend README](frontend/README.md): scripts, structure, and conventions.
- [Backend README](backend/README.md): setup, endpoints, and checks.

## Tech stack

| Area     | Choice                                                             |
| -------- | ------------------------------------------------------------------ |
| Frontend | React 19, TypeScript (strict), Vite, CSS Modules                   |
| Testing  | Vitest, React Testing Library, user-event                          |
| Quality  | ESLint (typed rules), Prettier, Husky, lint-staged, commitlint, CI |
| Backend  | FastAPI, Pydantic, uv, Gemini (bill reading); pytest, ruff, mypy   |
