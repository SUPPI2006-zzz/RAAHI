"""Standardized JSON response envelope builders."""

from __future__ import annotations

from typing import Any

from flask import Response, jsonify


def success_response(
    data: Any = None,
    *,
    meta: dict[str, Any] | None = None,
    status_code: int = 200,
) -> tuple[Response, int]:
    """Return a standardized successful JSON response."""
    payload = {
        "success": True,
        "data": data if data is not None else {},
        "error": None,
        "meta": meta if meta is not None else {},
    }
    return jsonify(payload), status_code


def error_response(
    code: str,
    message: str,
    *,
    status_code: int = 400,
    meta: dict[str, Any] | None = None,
) -> tuple[Response, int]:
    """Return a standardized JSON error response without internal details."""
    payload = {
        "success": False,
        "data": None,
        "error": {
            "code": code,
            "message": message,
        },
        "meta": meta if meta is not None else {},
    }
    return jsonify(payload), status_code
