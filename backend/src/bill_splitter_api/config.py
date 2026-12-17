from datetime import timedelta
from functools import lru_cache

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings, read from environment variables or a local `.env` file."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str
    # Signs login tokens. Anyone with it can log in as any user, so keep it long and secret.
    jwt_secret: SecretStr = Field(min_length=32)
    access_token_minutes: int = 15
    refresh_token_days: int = 30
    # Browsers only send Secure cookies over HTTPS. Turn off for plain-http local testing.
    cookie_secure: bool = True

    gemini_api_key: SecretStr | None = None
    gemini_model: str = "gemini-3.8-flash"
    # Tried in order when the main model is overloaded or rate limited.
    gemini_fallback_models: list[str] = ["gemini-3.7-flash", "gemini-3.5-flash-lite"]
    cors_origins: list[str] = ["http://localhost:5173"]
    max_upload_bytes: int = 8 * 1024 * 1024

    @field_validator("database_url")
    @classmethod
    def _use_asyncpg(cls, url: str) -> str:
        # Hosts hand out plain `postgresql://` URLs; SQLAlchemy needs the async driver named.
        return url.replace("postgresql://", "postgresql+asyncpg://", 1)

    @property
    def access_token_ttl(self) -> timedelta:
        return timedelta(minutes=self.access_token_minutes)

    @property
    def refresh_token_ttl(self) -> timedelta:
        return timedelta(days=self.refresh_token_days)


@lru_cache
def get_settings() -> Settings:
    return Settings()
