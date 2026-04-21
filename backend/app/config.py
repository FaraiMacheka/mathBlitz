from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    app_name: str = "Math Blitz API"
    api_prefix: str = "/api/v1"
    app_env: str = Field(default="dev", alias="APP_ENV")
    database_url: str = Field(alias="DATABASE_URL")
    secret_key: str = Field(alias="SECRET_KEY")
    access_token_expire_minutes: int = Field(default=1440, alias="ACCESS_TOKEN_EXPIRE_MINUTES")
    cors_origins: str = Field(default="http://localhost:5173", alias="CORS_ORIGINS")
    bcrypt_rounds: int = Field(default=12, alias="BCRYPT_ROUNDS")
    admin_end_points_user: str | None = Field(default=None, alias="ADMIN_END_POINTS_USER")
    admin_end_points_password: str | None = Field(default=None, alias="ADMIN_END_POINTS_PASSWORD")
    auto_create_tables: bool = Field(default=True, alias="AUTO_CREATE_TABLES")
    seed_on_startup: bool = Field(default=True, alias="SEED_ON_STARTUP")
    require_websocket_auth: bool = Field(default=False, alias="REQUIRE_WEBSOCKET_AUTH")

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() in {"prod", "production"}


@lru_cache
def get_settings() -> Settings:
    return Settings()
