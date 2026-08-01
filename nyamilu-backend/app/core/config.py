"""
Central app configuration, loaded from environment variables (.env in dev,
real env vars / secrets in prod). Never hardcode secrets here.
"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    env: str = "development"
    secret_key: str
    access_token_expire_minutes: int = 15
    refresh_token_expire_minutes: int = 15

    db_user: str
    db_password: str
    db_name: str
    db_host: str = "db"
    db_port: int = 5432

    redis_url: str
    celery_broker_url: str
    celery_result_backend: str

    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = "no-reply@nyamilu.school"

    # Comma-separated list, e.g. "http://localhost:5173,http://localhost:3000".
    # The frontend runs on a different port than this API during dev, so the
    # browser blocks cross-origin requests unless the frontend's origin is
    # listed here explicitly.
    cors_allowed_origins: str = "http://localhost:5173,http://localhost:3000"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_allowed_origins.split(",") if origin.strip()]

    @property
    def database_url(self) -> str:
        """
        Built from the individual DB_* values rather than stored as its own
        env var — previously DATABASE_URL and DB_PASSWORD could drift out of
        sync if only one was edited, causing password-auth failures that were
        confusing to debug. Single source of truth now.
        """
        return f"postgresql://{self.db_user}:{self.db_password}@{self.db_host}:{self.db_port}/{self.db_name}"


settings = Settings()