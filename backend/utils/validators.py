"""Input validation helpers for RAAHI REST API endpoints."""

from __future__ import annotations

import math
from typing import Any

from algorithms.route_reconstruction import DEFAULT_WALKING_SPEED_MPS


class ApiValidationError(ValueError):
    """Raised when request payload fields fail semantic validation."""

    def __init__(self, code: str, message: str, status_code: int = 422) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code


def require_non_empty_str(
    payload: dict[str, Any], field: str, *, max_length: int = 120
) -> str:
    """Validate that a required string field is present, non-empty, and bounded."""
    if field not in payload or payload[field] is None:
        raise ApiValidationError(
            "MISSING_FIELD", f"Required field '{field}' is missing.", 422
        )
    value = payload[field]
    if not isinstance(value, str) or not value.strip():
        raise ApiValidationError(
            "INVALID_FIELD", f"Field '{field}' must be a non-empty string.", 422
        )
    cleaned = value.strip()
    if len(cleaned) > max_length:
        raise ApiValidationError(
            "FIELD_TOO_LONG",
            f"Field '{field}' must not exceed {max_length} characters.",
            422,
        )
    return cleaned


def parse_bool(
    payload: dict[str, Any], field: str, default: bool = False
) -> bool:
    """Validate an optional boolean field strictly."""
    if field not in payload or payload[field] is None:
        return default
    value = payload[field]
    if not isinstance(value, bool):
        raise ApiValidationError(
            "INVALID_BOOLEAN", f"Field '{field}' must be a boolean.", 422
        )
    return value


def parse_walking_speed(
    payload: dict[str, Any],
    field: str = "walking_speed",
    default: float = DEFAULT_WALKING_SPEED_MPS,
) -> float:
    """Validate walking speed in meters per second (0.2 to 5.0 m/s)."""
    if field not in payload or payload[field] is None:
        return default
    value = payload[field]
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ApiValidationError(
            "INVALID_WALKING_SPEED",
            f"Field '{field}' must be a positive number.",
            422,
        )
    speed = float(value)
    if math.isnan(speed) or math.isinf(speed) or speed < 0.2 or speed > 5.0:
        raise ApiValidationError(
            "INVALID_WALKING_SPEED",
            f"Field '{field}' must be between 0.2 and 5.0 m/s.",
            422,
        )
    return speed


def parse_positive_int(
    payload: dict[str, Any],
    field: str,
    *,
    default: int,
    minimum: int = 1,
    maximum: int = 3,
) -> int:
    """Validate an integer parameter within [minimum, maximum]."""
    if field not in payload or payload[field] is None:
        return default
    value = payload[field]
    if isinstance(value, bool) or not isinstance(value, int):
        raise ApiValidationError(
            "INVALID_INTEGER",
            f"Field '{field}' must be an integer between {minimum} and {maximum}.",
            422,
        )
    if value < minimum or value > maximum:
        raise ApiValidationError(
            "OUT_OF_RANGE",
            f"Field '{field}' must be between {minimum} and {maximum}.",
            422,
        )
    return value


def parse_blocked_edges(
    payload: dict[str, Any], field: str = "blocked_edges"
) -> list[str]:
    """Validate an optional list of blocked edge IDs."""
    if field not in payload or payload[field] is None:
        return []
    value = payload[field]
    if not isinstance(value, list):
        raise ApiValidationError(
            "INVALID_BLOCKED_EDGES",
            f"Field '{field}' must be an array of edge IDs.",
            422,
        )
    if len(value) > 100:
        raise ApiValidationError(
            "TOO_MANY_BLOCKED_EDGES",
            "Cannot exclude more than 100 edges in a single request.",
            422,
        )
    cleaned: list[str] = []
    for item in value:
        if not isinstance(item, str) or not item.strip():
            raise ApiValidationError(
                "INVALID_BLOCKED_EDGES",
                f"Each entry in '{field}' must be a non-empty string.",
                422,
            )
        cleaned.append(item.strip())
    return cleaned


def parse_query_bool(raw: str | None, param_name: str) -> bool | None:
    """Parse an optional boolean query parameter."""
    if raw is None or raw == "":
        return None
    lowered = raw.strip().lower()
    if lowered in {"true", "1", "yes"}:
        return True
    if lowered in {"false", "0", "no"}:
        return False
    raise ApiValidationError(
        "INVALID_QUERY_PARAM",
        f"Query parameter '{param_name}' must be 'true' or 'false'.",
        422,
    )
