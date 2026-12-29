# Bill Splitter API

FastAPI backend for Bill Splitter. It reads bill photos with Google Gemini and returns the items
and charges in paise. It also handles accounts: email + password sign-up, with your name and UPI ID
saved to Postgres. Groups and split requests come next.

## Setup

Needs [uv](https://docs.astral.sh/uv/), which installs the right Python version itself, and
PostgreSQL (16+ works; CI uses 18).
To install uv on Windows, run the command below, then restart VS Code fully so terminals pick up the new PATH:

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

Create a database user and two databases (dev and tests), in `psql` as the `postgres` superuser:

```sql
CREATE ROLE bill_splitter LOGIN PASSWORD 'bill_splitter';
CREATE DATABASE bill_splitter OWNER bill_splitter;
CREATE DATABASE bill_splitter_test OWNER bill_splitter;
```

```powershell
cd backend
uv sync
Copy-Item .env.example .env   # then fill in GEMINI_API_KEY, DATABASE_URL and JWT_SECRET
uv run alembic upgrade head   # creates the tables
uv run fastapi dev src/bill_splitter_api/main.py
```

- API docs: http://localhost:8000/docs
- The frontend dev server forwards `/api` requests here, so run both together.
- Without a key, `/api/receipts/scan` returns 503 and the app falls back to the offline reader.
- If a Gemini model is overloaded (503), rate limited (429) or doesn't answer within
  `GEMINI_TIMEOUT_SECONDS` (default 10, Gemini then returns 504), the API moves straight on to
  each model in `GEMINI_FALLBACK_MODELS` in order. It only returns 502 when every model fails.
- Set `COOKIE_SECURE=false` locally. Browsers drop `Secure` cookies over plain http (for example
  when testing on your phone over Wi-Fi).

## Accounts

- Passwords are hashed with Argon2 (pwdlib). Login gives the same error for an unknown email and a
  wrong password, and still hashes in both cases so response time doesn't leak which one it was.
- Login sets two httpOnly, `SameSite=Lax` cookies: a 15-minute JWT access token (path `/api`) and
  a 30-day random refresh token (path `/api/auth`). Only the refresh token's SHA-256 hash is stored,
  and every refresh swaps it for a new one (rotation). Logout deletes it.
- The frontend and API share one origin (Vite proxy locally, a rewrite in production), so these are
  first-party cookies and no CORS credentials setup is needed in the browser.

## Endpoints

| Method | Path                 | Purpose                                                             |
| ------ | -------------------- | ------------------------------------------------------------------- |
| GET    | `/api/health`        | Health check                                                        |
| POST   | `/api/receipts/scan` | `multipart/form-data` field `photo` → `{ lines[], total }` in paise |
| POST   | `/api/auth/signup`   | `{ name, email, password }` → user + login cookies (409 if taken)   |
| POST   | `/api/auth/login`    | `{ email, password }` → user + login cookies (401 if wrong)         |
| POST   | `/api/auth/refresh`  | Swaps the refresh cookie for fresh login cookies                    |
| POST   | `/api/auth/logout`   | Ends the session and clears the cookies                             |
| GET    | `/api/me`            | The signed-in user (401 otherwise)                                  |
| PATCH  | `/api/me`            | Update `name` and/or `upi_id` (`null` clears the UPI ID)            |
| GET    | `/api/splits`        | The user's 20 most recently updated splits                          |
| PUT    | `/api/splits/{id}`   | `{ bill }` → create or replace that split (safe to retry)           |
| DELETE | `/api/splits/{id}`   | Delete a split (204, also when it's already gone)                   |

Splits are stored as JSONB documents owned by the frontend. The browser creates the ids, so
saving is an idempotent upsert. The server checks only that the bill is an object under 64 KB.

## Database migrations

Tables are managed with Alembic. After changing a model in `models.py`:

```powershell
uv run alembic revision --autogenerate -m "describe the change"   # review the generated file
uv run alembic upgrade head
```

## Checks

Tests run against a real Postgres database, `bill_splitter_test` by default (override with
`TEST_DATABASE_URL`). They migrate it from scratch and empty the tables before each test.

```powershell
uv run ruff format --check .
uv run ruff check .
uv run mypy src tests migrations
uv run pytest
```

## Layout

```
src/bill_splitter_api/
  main.py            app factory, CORS, health, database engine lifespan
  config.py          settings from env / .env (pydantic-settings)
  db.py              SQLAlchemy base model and per-request session
  accounts/
    router.py        sign up, log in, refresh, log out, profile; cookie handling
    models.py        users and refresh_tokens tables
    security.py      password hashing and tokens (pure, no database)
    schemas.py       request and response models, UPI ID validation
  splits/
    router.py        list, save (upsert), and delete the signed-in user's splits
    models.py        splits table (bill stored as JSONB)
    schemas.py       split id and bill size checks
  receipts/
    router.py        upload validation and HTTP errors
    extractor.py     Gemini call behind a ReceiptExtractor protocol (faked in tests)
    service.py       rupees → paise and clean-up rules (pure, unit tested)
    schemas.py       AI output and API response models
migrations/          Alembic environment and versions
tests/
```

Secrets (the Gemini key, `JWT_SECRET`) stay on the server. Never put them in the frontend, where
every visitor could read them.
