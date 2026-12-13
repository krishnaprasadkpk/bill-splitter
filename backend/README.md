# Bill Splitter API

FastAPI backend for Bill Splitter. Right now it reads bill photos with Google Gemini and
returns the items and charges in paise. Share links and accounts come later.

## Setup

Needs [uv](https://docs.astral.sh/uv/), which installs the right Python version itself.
To install it on Windows, run the command below, then restart VS Code fully so terminals pick up the new PATH:

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

```powershell
cd backend
uv sync
Copy-Item .env.example .env   # then paste your key into GEMINI_API_KEY
uv run fastapi dev src/bill_splitter_api/main.py
```

- API docs: http://localhost:8000/docs
- The frontend dev server forwards `/api` requests here, so run both together.
- Without a key, `/api/receipts/scan` returns 503 and the app falls back to the offline reader.
- If Gemini is overloaded (503) or rate limited (429), the API retries once and then tries each
  model in `GEMINI_FALLBACK_MODELS` in order. It only returns 502 when every model fails.

## Endpoints

| Method | Path                 | Purpose                                                             |
| ------ | -------------------- | ------------------------------------------------------------------- |
| GET    | `/api/health`        | Health check                                                        |
| POST   | `/api/receipts/scan` | `multipart/form-data` field `photo` → `{ lines[], total }` in paise |

## Checks

```powershell
uv run ruff format --check .
uv run ruff check .
uv run mypy src tests
uv run pytest
```

## Layout

```
src/bill_splitter_api/
  main.py            app factory, CORS, health
  config.py          settings from env / .env (pydantic-settings)
  receipts/
    router.py        upload validation and HTTP errors
    extractor.py     Gemini call behind a ReceiptExtractor protocol (faked in tests)
    service.py       rupees → paise and clean-up rules (pure, unit tested)
    schemas.py       AI output and API response models
tests/
```

The API key stays on the server. Never put it in the frontend, where every visitor could read it.
