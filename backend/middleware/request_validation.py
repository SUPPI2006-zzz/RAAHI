"""Request body parsing and pre-handler validation helpers."""

from __future__ import annotations

from typing import Any

from flask import request

from utils.validators import ApiValidationError


def get_json_body() -> dict[str, Any]:
    """Ensure the request has application/json content-type and a JSON object body."""
    if not request.is_json:
        raise ApiValidationError(
            "UNSUPPORTED_MEDIA_TYPE",
            "Content-Type must be application/json.",
            415,
        )
    data = request.get_json(silent=True)
    if data is None:
        raise ApiValidationError(
            "INVALID_JSON",
            "Request body must contain valid JSON.",
            400,
        )
    if not isinstance(data, dict):
        raise ApiValidationError(
            "INVALID_JSON_OBJECT",
            "Request JSON body must be an object.",
            400,
        )
    return data
