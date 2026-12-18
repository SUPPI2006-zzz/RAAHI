"""Centralized HTTP and application error handlers."""

from __future__ import annotations

from flask import Flask
from flask_limiter.errors import RateLimitExceeded
from werkzeug.exceptions import HTTPException, UnsupportedMediaType

from services.supabase_service import SupabaseServiceError
from utils.response_utils import error_response
from utils.validators import ApiValidationError


def register_error_handlers(app: Flask) -> None:
    """Register centralized JSON error handlers on the Flask app."""

    @app.errorhandler(ApiValidationError)
    def handle_validation_error(exc: ApiValidationError):
        return error_response(exc.code, exc.message, status_code=exc.status_code)

    @app.errorhandler(SupabaseServiceError)
    def handle_supabase_error(exc: SupabaseServiceError):
        return error_response(exc.code, exc.message, status_code=exc.status_code)

    @app.errorhandler(RateLimitExceeded)
    def handle_rate_limit(exc: RateLimitExceeded):
        retry_after = getattr(exc, "retry_after", None)
        if retry_after is None:
            retry_after = 60
        response, status = error_response(
            "RATE_LIMIT_EXCEEDED",
            "Too many requests. Please wait before retrying.",
            status_code=429,
            meta={
                "limit": str(exc.description),
                "retry_after_seconds": int(retry_after),
            },
        )
        response.headers.setdefault("Retry-After", str(int(retry_after)))
        return response, status

    @app.errorhandler(400)
    def handle_bad_request(_exc: HTTPException):
        return error_response(
            "BAD_REQUEST",
            "Malformed request body or syntax.",
            status_code=400,
        )

    @app.errorhandler(404)
    def handle_not_found(_exc: HTTPException):
        return error_response(
            "NOT_FOUND",
            "The requested resource was not found.",
            status_code=404,
        )

    @app.errorhandler(405)
    def handle_method_not_allowed(_exc: HTTPException):
        return error_response(
            "METHOD_NOT_ALLOWED",
            "HTTP method is not allowed for this endpoint.",
            status_code=405,
        )

    @app.errorhandler(413)
    def handle_payload_too_large(_exc: HTTPException):
        return error_response(
            "PAYLOAD_TOO_LARGE",
            "Request body exceeds maximum allowed size.",
            status_code=413,
        )

    @app.errorhandler(UnsupportedMediaType)
    @app.errorhandler(415)
    def handle_unsupported_media_type(_exc: HTTPException):
        return error_response(
            "UNSUPPORTED_MEDIA_TYPE",
            "Content-Type must be application/json.",
            status_code=415,
        )

    @app.errorhandler(503)
    def handle_service_unavailable(_exc: HTTPException):
        return error_response(
            "SERVICE_UNAVAILABLE",
            "Navigation service is temporarily unavailable.",
            status_code=503,
        )

    @app.errorhandler(Exception)
    def handle_unexpected_error(_exc: Exception):
        return error_response(
            "INTERNAL_SERVER_ERROR",
            "An unexpected internal error occurred.",
            status_code=500,
        )
