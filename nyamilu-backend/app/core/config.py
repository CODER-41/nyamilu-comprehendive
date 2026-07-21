"""
Central app configuration, loaded from environment variables (.env in dev,
real env vars / secrets in prod). Never hardcode secrets here.
"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    env: str = "development"
    secret_key: str
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 30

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

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def database_url(self) -> str:
        """
        Built from the individual DB_* values rather than stored as its own
        env var — keeps the password in exactly one place so it can't drift
        out of sync with DB_PASSWORD.
        """
        return f"postgresql://{self.db_user}:{self.db_password}@{self.db_host}:{self.db_port}/{self.db_name}"


settings = Settings()