from datetime import timedelta
from functools import lru_cache
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings, read from environment variables or a local `.env` file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        # Startup errors end up in hosting logs; never echo the (secret) values that were given.
        hide_input_in_errors=True,
    )

    database_url: str
    # Signs login tokens. Anyone with it can log in as any user, so keep it long and secret.
    jwt_secret: SecretStr = Field(min_length=32)
    access_token_minutes: int = 15
    refresh_token_days: int = 30
    # Browsers only send Secure cookies over HTTPS. Turn off for plain-http local testing.
    cookie_secure: bool = True

    gemini_api_key: SecretStr | None = None
    gemini_model: str = "gemini-3.8-flash"
    # Tried in order when the main model is overloaded, rate limited or too slow. All are on the
    # free tier; the Flash-Lite models come last because they are less accurate but rarely busy.
    gemini_fallback_models: list[str] = [
        "gemini-4-hydrogen",
        "gemini-3.5-flash-lite",
        "gemini-3.1-flash-lite",
    ]
    # Each model gets this long to answer before the next one is tried.
    gemini_timeout_seconds: float = 10
    cors_origins: list[str] = ["http://localhost:5173"]
    max_upload_bytes: int = 8 * 1024 * 1024

    @field_validator("database_url")
    @classmethod
    def _use_asyncpg(cls, url: str) -> str:
        # Hosts hand out plain `postgres://` or `postgresql://` URLs written for libpq, the C
        # driver. SQLAlchemy needs the async driver named, and asyncpg calls `sslmode` `ssl`
        # and has no `channel_binding` option (it uses the secure SCRAM login regardless).
        scheme, sep, rest = url.partition("://")
        if scheme in {"postgres", "postgresql"}:
            url = f"postgresql+asyncpg{sep}{rest}"
        parts = urlsplit(url)
        query = [
            ("ssl" if key == "sslmode" else key, value)
            for key, value in parse_qsl(parts.query)
            if key != "channel_binding"
        ]
        return urlunsplit(parts._replace(query=urlencode(query)))

    @property
    def access_token_ttl(self) -> timedelta:
        return timedelta(minutes=self.access_token_minutes)

    @property
    def refresh_token_ttl(self) -> timedelta:
        return timedelta(days=self.refresh_token_days)


@lru_cache
def get_settings() -> Settings:
    return Settings()
