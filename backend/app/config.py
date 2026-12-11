from pydantic_settings import BaseSettings, SettingsConfigDict


def normalize_database_url(url: str) -> str:
    """Hosts hand out "postgres://..." or "postgresql://..."; SQLAlchemy needs the driver name too."""
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix) :]
    return url


class Settings(BaseSettings):
    """Reads values from environment variables or the .env file."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    secret_key: str = ""
    database_url: str = "sqlite:///./tailorcv.db"
    cors_origins: str = "http://localhost:5173"
    access_token_minutes: int = 60 * 24 * 7  # one week
    allow_registration: bool = True  # set to false after you have made your own account

    # AI (optional). Without these the app simply uses its built-in analyzer.
    gemini_api_key: str = ""
    gemini_model: str = ""  # copy the exact model id from Google AI Studio
    ai_daily_limit: int = 20  # per user per day, protects the free quota

    # App base URL, used to build password-reset links. Falls back to the dev frontend.
    app_base_url: str = "http://localhost:5173"

    # SMTP (optional). Without these, reset links are only printed to the server log.
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_from: str = ""

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
