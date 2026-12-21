from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="VV_", env_file=".env", extra="ignore")

    # Sécurisé par défaut : il faut demander explicitement le mode développement.
    environment: Literal["development", "staging", "production"] = "production"
    version: str = "0.1.0"


@lru_cache
def get_settings() -> Settings:
    return Settings()
