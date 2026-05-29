from pydantic_settings import BaseSettings
from pydantic import model_validator, Field
from typing import Optional
import os
import urllib.parse

class Settings(BaseSettings):
    PROJECT_NAME: str = "Queue-less BHARAT"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # DB (Use 'localhost' for native run, 'db' for Docker)
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = "postgres"
    POSTGRES_SERVER: str = "localhost"
    POSTGRES_PORT: str = "5432"
    POSTGRES_DB: str = "queless_bharat"
    DATABASE_URL: str = ""
    
    # JWT
    SECRET_KEY: str = "a_very_secret_key_for_hackathon"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # REDIS (Use 'localhost' for native run, 'redis' for Docker)
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # Extra envs from user .env to prevent validation errors
    GOOGLE_MAPS_API_KEY: Optional[str] = None
    REDIS_HOST: Optional[str] = "localhost"
    REDIS_PORT: Optional[str] = "6379"

    @model_validator(mode='after')
    def assemble_urls(self) -> 'Settings':
        # 1. Always rebuild DATABASE_URL from POSTGRES_* parts so that
        #    special characters in the password are properly percent-encoded.
        #    This avoids issues with '@' or other chars breaking URL parsing.
        password = urllib.parse.quote(self.POSTGRES_PASSWORD, safe="")
        self.DATABASE_URL = (
            f"postgresql+asyncpg://{self.POSTGRES_USER}:{password}"
            f"@{self.POSTGRES_SERVER}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        )

        # 2. Prefer REDIS_HOST/PORT if they seem non-default
        if self.REDIS_HOST and self.REDIS_PORT and "localhost" in self.REDIS_URL:
             self.REDIS_URL = f"redis://{self.REDIS_HOST}:{self.REDIS_PORT}/0"
             
        return self

    model_config = {
        "case_sensitive": True,
        "env_file": os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))), ".env"),
        "extra": "ignore"
    }

settings = Settings()
