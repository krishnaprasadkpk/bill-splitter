# Production image for the API. Render builds it from this file; nothing runs Docker locally.
FROM ghcr.io/astral-sh/uv:python3.13-bookworm-slim

WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PATH="/app/.venv/bin:$PATH"

# Dependencies first, so code-only changes reuse this cached layer.
COPY pyproject.toml uv.lock README.md ./
RUN uv sync --frozen --no-dev --no-install-project

COPY alembic.ini ./
COPY migrations ./migrations
COPY src ./src
RUN uv sync --frozen --no-dev

# Bring the database schema up to date, then serve. Render sets PORT.
CMD ["sh", "-c", "alembic upgrade head && fastapi run src/bill_splitter_api/main.py --port ${PORT:-8000}"]
