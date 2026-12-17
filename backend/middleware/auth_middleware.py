"""Supabase JWT authentication middleware for protected Flask endpoints."""

from __future__ import annotations

from functools import wraps
from typing import Any, Callable

import jwt
from flask import current_app, g, request
from jwt import InvalidTokenError, PyJWKClient

from utils.response_utils import error_response


def _get_jwk_client(supabase_url: str) -> PyJWKClient:
    """Return a cached PyJWKClient for the configured Supabase project."""
    cache = current_app.extensions.setdefault("jwk_clients", {})
    if supabase_url not in cache:
        jwks_url = f"{supabase_url}/auth/v1/.well-known/jwks.json"
        cache[supabase_url] = PyJWKClient(jwks_url, cache_keys=True)
    return cache[supabase_url]


def verify_supabase_token(token: str) -> dict[str, Any]:
    """Verify a Supabase access token's signature, issuer, audience, and expiry."""
    supabase_url = current_app.config.get("SUPABASE_URL", "").rstrip("/")
    audience = current_app.config.get("SUPABASE_JWT_AUDIENCE", "authenticated")
    jwt_secret = current_app.config.get("SUPABASE_JWT_SECRET", "")

    if not supabase_url:
        raise RuntimeError("SUPABASE_URL is not configured.")

    expected_issuer = f"{supabase_url}/auth/v1"
    header = jwt.get_unverified_header(token)
    alg = header.get("alg", "")

    if alg in {"ES256", "RS256"}:
        jwk_client = _get_jwk_client(supabase_url)
        signing_key = jwk_client.get_signing_key_from_jwt(token).key
        claims = jwt.decode(
            token,
            signing_key,
            algorithms=[alg],
            audience=audience,
            issuer=expected_issuer,
            options={"require": ["exp", "sub", "iss", "aud"]},
        )
    elif alg == "HS256" and jwt_secret:
        claims = jwt.decode(
            token,
            jwt_secret,
            algorithms=["HS256"],
            audience=audience,
            issuer=expected_issuer,
            options={"require": ["exp", "sub", "iss", "aud"]},
        )
    else:
        raise InvalidTokenError(f"Unsupported or unconfigured token algorithm: {alg!r}")

    sub = claims.get("sub")
    if not isinstance(sub, str) or not sub.strip():
        raise InvalidTokenError("Token is missing a valid 'sub' user identifier.")

    return claims


def require_auth(fn: Callable) -> Callable:
    """Decorator enforcing a valid Supabase Bearer JWT on protected endpoints."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return error_response(
                "UNAUTHORIZED",
                "Authentication required. Provide a valid Bearer access token.",
                status_code=401,
            )

        token = auth_header[len("Bearer ") :].strip()
        if not token:
            return error_response(
                "UNAUTHORIZED",
                "Bearer access token cannot be empty.",
                status_code=401,
            )

        try:
            claims = verify_supabase_token(token)
        except RuntimeError:
            return error_response(
                "AUTH_NOT_CONFIGURED",
                "Authentication service is not configured on this server.",
                status_code=503,
            )
        except InvalidTokenError:
            return error_response(
                "INVALID_TOKEN",
                "Access token is invalid or expired.",
                status_code=401,
            )

        g.current_user_id = claims["sub"]
        g.current_user_email = claims.get("email")
        g.access_token = token
        g.jwt_claims = claims
        return fn(*args, **kwargs)

    return wrapper
