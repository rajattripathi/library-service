from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    database_url: str
    api_key: str = "dev-library-key-change-in-production"
    loan_duration_days: int = 14
    log_level: str = "INFO"
    environment: str = "development"
    allowed_origins: str = "http://localhost:3000"
    db_pool_size: int = 10
    db_max_overflow: int = 20

    @property
    def allowed_origins_list(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",")]


settings = Settings()
