from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file='.env',
        env_file_encoding='utf-8',
        extra='ignore',
    )

    supabase_url: str = ''
    supabase_anon_key: str = ''
    supabase_jwt_secret: str = ''
    allowed_origins: str = 'http://localhost:5173,http://localhost:5179,http://localhost:4173'
    environment: str = 'development'

    @property
    def is_supabase_configured(self) -> bool:
        return bool(self.supabase_url.strip() and self.supabase_anon_key.strip())

    @property
    def normalized_supabase_url(self) -> str:
        return self.supabase_url.strip().rstrip('/')

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(',') if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
