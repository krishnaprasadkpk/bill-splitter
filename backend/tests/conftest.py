import asyncio
import os
from pathlib import Path

import asyncpg
import pytest
from alembic import command
from alembic.config import Config

# Tests always use their own database, never the one in `.env`. Override with TEST_DATABASE_URL.
TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+asyncpg://bill_splitter:bill_splitter@localhost:5432/bill_splitter_test",
)
os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ["JWT_SECRET"] = "test-secret-that-is-at-least-32-characters-long"
os.environ["COOKIE_SECURE"] = "false"

BACKEND_DIR = Path(__file__).resolve().parent.parent


@pytest.fixture(scope="session")
def migrated_database() -> None:
    """Rebuilds the test database from the migrations once per test run."""
    config = Config(BACKEND_DIR / "alembic.ini")
    config.attributes["database_url"] = TEST_DATABASE_URL
    config.attributes["configure_logger"] = False
    command.downgrade(config, "base")
    command.upgrade(config, "head")


@pytest.fixture
def database(migrated_database: None) -> None:
    """An empty database for each test."""

    async def truncate() -> None:
        connection = await asyncpg.connect(TEST_DATABASE_URL.replace("+asyncpg", ""))
        try:
            await connection.execute("TRUNCATE users, refresh_tokens, splits")
        finally:
            await connection.close()

    asyncio.run(truncate())
