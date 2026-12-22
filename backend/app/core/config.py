from functools import lru_cache
from typing import Literal

from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="VV_", env_file=".env", extra="ignore")

    # Sécurisé par défaut : il faut demander explicitement le mode développement.
    environment: Literal["development", "staging", "production"] = "production"
    version: str = "0.2.0"
    redis_url: SecretStr = SecretStr("redis://localhost:6379/0")
    turnstile_secret: SecretStr = SecretStr("")
    ip_hash_secret: SecretStr = SecretStr("")
    proxy_secret: SecretStr = SecretStr("")
    deepseek_api_key: SecretStr = SecretStr("")
    deepseek_model: str = "deepseek-v4-pro"
    smtp_user: str = ""
    smtp_password: SecretStr = SecretStr("")
    cron_secret: SecretStr = SecretStr("")
    allowed_origin: str = "http://localhost:8000"

    @model_validator(mode="after")
    def require_secrets(self) -> "Settings":
        if self.environment == "development":
            return self
        if not self.turnstile_secret.get_secret_value():
            raise ValueError("VV_TURNSTILE_SECRET est obligatoire")
        if len(self.ip_hash_secret.get_secret_value()) < 32:
            raise ValueError("VV_IP_HASH_SECRET doit contenir au moins 32 caractères")
        if len(self.proxy_secret.get_secret_value()) < 32:
            raise ValueError("VV_PROXY_SECRET doit contenir au moins 32 caractères")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
