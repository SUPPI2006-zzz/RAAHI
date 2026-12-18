"""Environment-aware configuration classes for the RAAHI Flask backend."""

from __future__ import annotations

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent


def _parse_origins(raw: str) -> list[str]:
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


class BaseConfig:
    """Shared default configuration."""

    APP_NAME = "raahi-backend"
    APP_VERSION = "0.2.0"
    DEBUG = False
    TESTING = False

    DATASET_PATH = os.getenv(
        "RAAHI_DATASET_PATH", str(BASE_DIR / "data" / "demo_campus.json")
    )
    MAX_CONTENT_LENGTH = int(os.getenv("MAX_CONTENT_LENGTH", 1048576))
    MAX_TRACE_EVENTS = int(os.getenv("MAX_TRACE_EVENTS", 2000))

    ALLOWED_ORIGINS = _parse_origins(
        os.getenv(
            "ALLOWED_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173",
        )
    )

    SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
    SUPABASE_PUBLISHABLE_KEY = (
        os.getenv("SUPABASE_PUBLISHABLE_KEY") or os.getenv("SUPABASE_ANON_KEY", "")
    ).strip()
    SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET", "").strip()
    SUPABASE_JWT_AUDIENCE = os.getenv("SUPABASE_JWT_AUDIENCE", "authenticated").strip()

    RATELIMIT_ENABLED = True
    RATELIMIT_STORAGE_URI = os.getenv("RATELIMIT_STORAGE_URI", "memory://")
    RATELIMIT_HEADERS_ENABLED = True
    RATELIMIT_STRATEGY = "fixed-window"
    RATELIMIT_SWALLOW_ERRORS = True

    TRUSTED_PROXY_COUNT = int(os.getenv("TRUSTED_PROXY_COUNT", "0"))

    RATE_LIMIT_DEFAULT = os.getenv("RATE_LIMIT_DEFAULT", "120 per minute")
    RATE_LIMIT_SEARCH = os.getenv("RATE_LIMIT_SEARCH", "60 per minute")
    RATE_LIMIT_LOCATIONS = os.getenv("RATE_LIMIT_LOCATIONS", "120 per minute")
    RATE_LIMIT_ROUTES = os.getenv("RATE_LIMIT_ROUTES", "30 per minute")
    RATE_LIMIT_ALTERNATIVES = os.getenv("RATE_LIMIT_ALTERNATIVES", "15 per minute")
    RATE_LIMIT_ALGORITHMS = os.getenv("RATE_LIMIT_ALGORITHMS", "30 per minute")
    RATE_LIMIT_ALGORITHM_COMPARE = os.getenv(
        "RATE_LIMIT_ALGORITHM_COMPARE", "10 per minute"
    )
    RATE_LIMIT_PERSONAL_WRITES = os.getenv(
        "RATE_LIMIT_PERSONAL_WRITES", "30 per minute"
    )


class DevelopmentConfig(BaseConfig):
    """Local development configuration."""

    DEBUG = True


class TestingConfig(BaseConfig):
    """Automated testing configuration with isolated in-memory state."""

    TESTING = True
    DEBUG = False
    RATELIMIT_STORAGE_URI = "memory://"
    RATELIMIT_ENABLED = False


class ProductionConfig(BaseConfig):
    """Production deployment configuration (e.g., Render)."""

    DEBUG = False
    TESTING = False
    TRUSTED_PROXY_COUNT = int(os.getenv("TRUSTED_PROXY_COUNT", "1"))


CONFIG_MAP = {
    "development": DevelopmentConfig,
    "testing": TestingConfig,
    "production": ProductionConfig,
}


def get_config(env_name: str | None = None) -> type[BaseConfig]:
    """Return the configuration class for the requested environment."""
    key = (env_name or os.getenv("FLASK_ENV", "development")).strip().lower()
    return CONFIG_MAP.get(key, DevelopmentConfig)
