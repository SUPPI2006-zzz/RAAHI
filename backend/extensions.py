"""Shared Flask extension instances and rate-limiting key helpers."""

from __future__ import annotations

from flask import g
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address


def get_rate_limit_key() -> str:
    """Rate-limit by verified user ID when authenticated, else by client IP."""
    user_id = getattr(g, "current_user_id", None)
    if isinstance(user_id, str) and user_id:
        return f"user:{user_id}"
    return f"ip:{get_remote_address()}"


limiter = Limiter(key_func=get_rate_limit_key)
