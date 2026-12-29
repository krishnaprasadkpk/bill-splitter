import pytest

from bill_splitter_api.config import Settings


@pytest.mark.parametrize(
    ("given", "expected"),
    [
        (
            # Neon's connection string
            "postgresql://u:p@ep-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require",
            "postgresql+asyncpg://u:p@ep-1.aws.neon.tech/neondb?ssl=require",
        ),
        ("postgres://u:p@host:5432/db", "postgresql+asyncpg://u:p@host:5432/db"),
        ("postgresql+asyncpg://u:p@localhost/db", "postgresql+asyncpg://u:p@localhost/db"),
    ],
)
def test_database_url_is_made_ready_for_asyncpg(given: str, expected: str) -> None:
    assert Settings(database_url=given).database_url == expected
