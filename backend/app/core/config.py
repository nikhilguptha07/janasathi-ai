from functools import lru_cache
from pathlib import Path
from typing import Literal
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
BACKEND_ENV_FILE = BACKEND_DIR / '.env'


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_ENV_FILE),
        env_file_encoding='utf-8',
        extra='ignore',
    )

    supabase_url: str = ''
    supabase_publishable_key: str = ''
    supabase_anon_key: str = ''
    supabase_secret_key: str = ''
    supabase_service_role_key: str = ''
    supabase_jwt_secret: str = ''
    allowed_origins: str = (
        'http://localhost:5173,http://localhost:5174,http://localhost:5179,http://localhost:4173'
    )
    environment: str = 'development'

    # Project Monolith 2.0 — Controlled Rollout Email Two-Step Verification
    email_otp_mode: Literal['off', 'optional', 'required'] = 'off'
    email_otp_ttl_seconds: int = 300
    email_otp_resend_cooldown_seconds: int = 60
    email_otp_max_attempts: int = 5
    email_otp_session_ttl_seconds: int = 43200
    otp_hmac_secret: str = ''
    otp_sqlite_path: str = str(BACKEND_DIR / '.otp_store.sqlite3')

    # Resend Transactional Email Provider (server-side only; never exposed to client)
    resend_api_key: str = ''
    resend_from_email: str = ''
    resend_reply_to: str = ''
    resend_base_url: str = 'https://api.resend.com'
    resend_timeout_seconds: float = 12.0

    # Phase 4-6 AI Providers (server-side only; never exposed to client)
    gemini_api_key: str = ''
    gemini_model: str = 'gemini-4-hydrogen'
    gemini_thinking_level: str = 'LOW'
    gemini_timeout_seconds: float = 20.0
    gemini_max_retries: int = 2
    gemini_retry_base_seconds: float = 0.8
    adaption_api_key: str = ''
    adaption_base_url: str = 'https://api.prod.adaptionlabs.ai/api/v1'
    adaption_model: str = 'qwen3.5-397b'
    adaption_timeout_seconds: float = 30.0
    ai_max_output_tokens: int = 800
    ai_rate_limit_requests: int = 20
    ai_rate_limit_window_seconds: int = 60

    @property
    def is_gemini_configured(self) -> bool:
        return bool(self.gemini_api_key.strip())

    @property
    def is_adaption_configured(self) -> bool:
        return bool(self.adaption_api_key.strip())

    @property
    def effective_supabase_key(self) -> str:
        """
        Prefer the modern Supabase Publishable Key (sb_publishable_...) while
        retaining fallback support for legacy anon keys if provided.
        Never used for privileged ledger writes.
        """
        return (self.supabase_publishable_key or self.supabase_anon_key).strip()

    @property
    def effective_supabase_secret_key(self) -> str:
        """
        Server-only secret key reserved strictly for the isolated Email OTP ledger
        and session verification RPC (`email_otp_challenges` / `citizen_verified_sessions`).
        Never exposed to browser bundles and never used to bypass citizen RLS reads/writes.
        """
        return (self.supabase_secret_key or self.supabase_service_role_key).strip()

    @property
    def is_supabase_configured(self) -> bool:
        return bool(self.supabase_url.strip() and self.effective_supabase_key)

    @property
    def is_resend_configured(self) -> bool:
        return bool(self.resend_api_key.strip() and self.resend_from_email.strip())

    @property
    def is_otp_durable_postgres_configured(self) -> bool:
        return bool(self.is_supabase_configured and self.effective_supabase_secret_key)

    @property
    def is_otp_hmac_configured(self) -> bool:
        return len(self.otp_hmac_secret.strip()) >= 16

    @property
    def normalized_supabase_url(self) -> str:
        return self.supabase_url.strip().rstrip('/')

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(',') if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
