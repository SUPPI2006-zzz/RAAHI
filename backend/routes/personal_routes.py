"""Protected personal data Blueprints (profile, favourites, saved routes, history, preferences)."""

from __future__ import annotations

import uuid
from typing import Any

from flask import Blueprint, current_app, g, request

from extensions import limiter
from middleware.auth_middleware import require_auth
from middleware.request_validation import get_json_body
from utils.response_utils import error_response, success_response
from utils.validators import (
    ApiValidationError,
    parse_bool,
    parse_walking_speed,
    require_non_empty_str,
)

personal_bp = Blueprint("personal", __name__, url_prefix="/api")


def _rate_limit_default() -> str:
    return current_app.config.get("RATE_LIMIT_DEFAULT", "120 per minute")


def _rate_limit_personal_writes() -> str:
    return current_app.config.get("RATE_LIMIT_PERSONAL_WRITES", "30 per minute")


def _get_db():
    db = current_app.extensions.get("supabase_service")
    if db is None or not db.is_configured:
        return None
    return db


def _parse_pagination() -> tuple[int, int]:
    limit_raw = request.args.get("limit", "20")
    offset_raw = request.args.get("offset", "0")
    try:
        limit = int(limit_raw)
        offset = int(offset_raw)
    except ValueError as exc:
        raise ApiValidationError(
            "INVALID_PAGINATION",
            "Pagination parameters 'limit' and 'offset' must be integers.",
            422,
        ) from exc
    if limit < 1 or limit > 100:
        raise ApiValidationError(
            "INVALID_PAGINATION", "Parameter 'limit' must be between 1 and 100.", 422
        )
    if offset < 0:
        raise ApiValidationError(
            "INVALID_PAGINATION", "Parameter 'offset' cannot be negative.", 422
        )
    return limit, offset


def _validate_uuid(record_id: str) -> str:
    try:
        return str(uuid.UUID(record_id))
    except ValueError as exc:
        raise ApiValidationError(
            "INVALID_ID", "Record ID must be a valid UUID.", 422
        ) from exc


def _require_location_exists(location_id: str, field_name: str) -> None:
    nav = current_app.extensions.get("navigation_service")
    if nav is not None and not nav.graph.has_location(location_id):
        raise ApiValidationError(
            "INVALID_LOCATION",
            f"Location '{location_id}' in '{field_name}' does not exist.",
            422,
        )


# ============================================================
# PROFILE
# ============================================================
@personal_bp.get("/profile")
@limiter.limit(_rate_limit_default)
@require_auth
def get_profile():
    db = _get_db()
    if db is None:
        return error_response(
            "DATABASE_NOT_CONFIGURED",
            "Supabase database is not configured.",
            status_code=503,
        )
    rows = db.select(
        "profiles",
        access_token=g.access_token,
        filters={"id": f"eq.{g.current_user_id}"},
        limit=1,
    )
    if not rows:
        return error_response("PROFILE_NOT_FOUND", "User profile not found.", status_code=404)
    return success_response({"profile": rows[0]})


@personal_bp.patch("/profile")
@require_auth
@limiter.limit(_rate_limit_personal_writes)
def update_profile():
    db = _get_db()
    if db is None:
        return error_response(
            "DATABASE_NOT_CONFIGURED",
            "Supabase database is not configured.",
            status_code=503,
        )
    body = get_json_body()
    updates: dict[str, Any] = {}
    if "full_name" in body:
        if not isinstance(body["full_name"], str) or len(body["full_name"].strip()) > 120:
            raise ApiValidationError(
                "INVALID_FULL_NAME",
                "Field 'full_name' must be a string under 120 characters.",
                422,
            )
        updates["full_name"] = body["full_name"].strip()
    if "avatar_url" in body:
        if body["avatar_url"] is not None and (
            not isinstance(body["avatar_url"], str) or len(body["avatar_url"]) > 500
        ):
            raise ApiValidationError(
                "INVALID_AVATAR_URL",
                "Field 'avatar_url' must be a string under 500 characters or null.",
                422,
            )
        updates["avatar_url"] = body["avatar_url"]

    if not updates:
        raise ApiValidationError(
            "EMPTY_UPDATE", "Provide at least one updatable profile field.", 422
        )

    rows = db.update(
        "profiles",
        access_token=g.access_token,
        filters={"id": f"eq.{g.current_user_id}"},
        payload=updates,
    )
    if not rows:
        return error_response("PROFILE_NOT_FOUND", "User profile not found.", status_code=404)
    return success_response({"profile": rows[0]})


# ============================================================
# FAVOURITE LOCATIONS
# ============================================================
@personal_bp.get("/favourites")
@limiter.limit(_rate_limit_default)
@require_auth
def list_favourites():
    db = _get_db()
    if db is None:
        return error_response(
            "DATABASE_NOT_CONFIGURED",
            "Supabase database is not configured.",
            status_code=503,
        )
    limit, offset = _parse_pagination()
    rows = db.select(
        "favourite_locations",
        access_token=g.access_token,
        filters={"user_id": f"eq.{g.current_user_id}"},
        order="created_at.desc",
        limit=limit,
        offset=offset,
    )
    return success_response(
        {"favourites": rows, "count": len(rows)},
        meta={"limit": limit, "offset": offset},
    )


@personal_bp.post("/favourites")
@require_auth
@limiter.limit(_rate_limit_personal_writes)
def add_favourite():
    db = _get_db()
    if db is None:
        return error_response(
            "DATABASE_NOT_CONFIGURED",
            "Supabase database is not configured.",
            status_code=503,
        )
    body = get_json_body()
    location_id = require_non_empty_str(body, "location_id")
    _require_location_exists(location_id, "location_id")

    label = body.get("label")
    if label is not None:
        if not isinstance(label, str) or len(label.strip()) > 80:
            raise ApiValidationError(
                "INVALID_LABEL", "Field 'label' must be a string under 80 characters.", 422
            )
        label = label.strip() or None

    existing = db.select(
        "favourite_locations",
        access_token=g.access_token,
        filters={
            "user_id": f"eq.{g.current_user_id}",
            "location_id": f"eq.{location_id}",
        },
        limit=1,
    )
    if existing:
        return error_response(
            "DUPLICATE_RECORD",
            f"Location '{location_id}' is already in your favourites.",
            status_code=409,
        )

    created = db.insert(
        "favourite_locations",
        access_token=g.access_token,
        payload={
            "user_id": g.current_user_id,
            "location_id": location_id,
            "label": label,
        },
    )
    return success_response({"favourite": created}, status_code=201)


@personal_bp.delete("/favourites/<string:favourite_id>")
@require_auth
@limiter.limit(_rate_limit_personal_writes)
def delete_favourite(favourite_id: str):
    db = _get_db()
    if db is None:
        return error_response(
            "DATABASE_NOT_CONFIGURED",
            "Supabase database is not configured.",
            status_code=503,
        )
    clean_id = _validate_uuid(favourite_id)
    deleted = db.delete(
        "favourite_locations",
        access_token=g.access_token,
        filters={"id": f"eq.{clean_id}", "user_id": f"eq.{g.current_user_id}"},
    )
    if not deleted:
        return error_response(
            "RECORD_NOT_FOUND", "Favourite location not found.", status_code=404
        )
    return success_response({"deleted": deleted[0]})


# ============================================================
# SAVED ROUTES
# ============================================================
@personal_bp.get("/saved-routes")
@limiter.limit(_rate_limit_default)
@require_auth
def list_saved_routes():
    db = _get_db()
    if db is None:
        return error_response(
            "DATABASE_NOT_CONFIGURED",
            "Supabase database is not configured.",
            status_code=503,
        )
    limit, offset = _parse_pagination()
    rows = db.select(
        "saved_routes",
        access_token=g.access_token,
        filters={"user_id": f"eq.{g.current_user_id}"},
        order="created_at.desc",
        limit=limit,
        offset=offset,
    )
    return success_response(
        {"saved_routes": rows, "count": len(rows)},
        meta={"limit": limit, "offset": offset},
    )


@personal_bp.post("/saved-routes")
@require_auth
@limiter.limit(_rate_limit_personal_writes)
def save_route():
    db = _get_db()
    if db is None:
        return error_response(
            "DATABASE_NOT_CONFIGURED",
            "Supabase database is not configured.",
            status_code=503,
        )
    body = get_json_body()
    name = require_non_empty_str(body, "name")
    source_id = require_non_empty_str(body, "source_location_id")
    dest_id = require_non_empty_str(body, "destination_location_id")
    _require_location_exists(source_id, "source_location_id")
    _require_location_exists(dest_id, "destination_location_id")

    accessible_only = parse_bool(body, "accessible_only", default=False)
    algorithm = body.get("algorithm", "Dijkstra")
    if not isinstance(algorithm, str) or algorithm not in {"Dijkstra", "BFS", "DFS", "Yen-Dijkstra"}:
        raise ApiValidationError("INVALID_ALGORITHM", "Invalid algorithm name.", 422)

    distance = body.get("distance_meters", 0.0)
    est_time = body.get("estimated_time_seconds", 0.0)
    if (
        isinstance(distance, bool)
        or not isinstance(distance, (int, float))
        or distance < 0
    ):
        raise ApiValidationError("INVALID_DISTANCE", "Distance must be >= 0.", 422)
    if (
        isinstance(est_time, bool)
        or not isinstance(est_time, (int, float))
        or est_time < 0
    ):
        raise ApiValidationError("INVALID_TIME", "Estimated time must be >= 0.", 422)

    path_nodes = body.get("path_node_ids", [])
    if not isinstance(path_nodes, list) or not all(isinstance(n, str) for n in path_nodes):
        raise ApiValidationError("INVALID_PATH", "path_node_ids must be a list of strings.", 422)

    created = db.insert(
        "saved_routes",
        access_token=g.access_token,
        payload={
            "user_id": g.current_user_id,
            "name": name[:120],
            "source_location_id": source_id,
            "destination_location_id": dest_id,
            "accessible_only": accessible_only,
            "algorithm": algorithm,
            "distance_meters": float(distance),
            "estimated_time_seconds": float(est_time),
            "path_node_ids": path_nodes,
        },
    )
    return success_response({"saved_route": created}, status_code=201)


@personal_bp.delete("/saved-routes/<string:route_id>")
@require_auth
@limiter.limit(_rate_limit_personal_writes)
def delete_saved_route(route_id: str):
    db = _get_db()
    if db is None:
        return error_response(
            "DATABASE_NOT_CONFIGURED",
            "Supabase database is not configured.",
            status_code=503,
        )
    clean_id = _validate_uuid(route_id)
    deleted = db.delete(
        "saved_routes",
        access_token=g.access_token,
        filters={"id": f"eq.{clean_id}", "user_id": f"eq.{g.current_user_id}"},
    )
    if not deleted:
        return error_response("RECORD_NOT_FOUND", "Saved route not found.", status_code=404)
    return success_response({"deleted": deleted[0]})


# ============================================================
# ROUTE HISTORY
# ============================================================
@personal_bp.get("/history")
@limiter.limit(_rate_limit_default)
@require_auth
def list_history():
    db = _get_db()
    if db is None:
        return error_response(
            "DATABASE_NOT_CONFIGURED",
            "Supabase database is not configured.",
            status_code=503,
        )
    limit, offset = _parse_pagination()
    rows = db.select(
        "route_history",
        access_token=g.access_token,
        filters={"user_id": f"eq.{g.current_user_id}"},
        order="created_at.desc",
        limit=limit,
        offset=offset,
    )
    return success_response(
        {"history": rows, "count": len(rows)},
        meta={"limit": limit, "offset": offset},
    )


@personal_bp.post("/history")
@require_auth
@limiter.limit(_rate_limit_personal_writes)
def add_history():
    db = _get_db()
    if db is None:
        return error_response(
            "DATABASE_NOT_CONFIGURED",
            "Supabase database is not configured.",
            status_code=503,
        )
    body = get_json_body()
    source_id = require_non_empty_str(body, "source_location_id")
    dest_id = require_non_empty_str(body, "destination_location_id")
    _require_location_exists(source_id, "source_location_id")
    _require_location_exists(dest_id, "destination_location_id")

    accessible_only = parse_bool(body, "accessible_only", default=False)
    algorithm = body.get("algorithm", "Dijkstra")
    if not isinstance(algorithm, str) or algorithm not in {"Dijkstra", "BFS", "DFS", "Yen-Dijkstra"}:
        raise ApiValidationError("INVALID_ALGORITHM", "Invalid algorithm name.", 422)

    distance = body.get("distance_meters", 0.0)
    est_time = body.get("estimated_time_seconds", 0.0)
    if isinstance(distance, bool) or not isinstance(distance, (int, float)) or distance < 0:
        raise ApiValidationError("INVALID_DISTANCE", "Distance must be >= 0.", 422)
    if isinstance(est_time, bool) or not isinstance(est_time, (int, float)) or est_time < 0:
        raise ApiValidationError("INVALID_TIME", "Estimated time must be >= 0.", 422)

    path_nodes = body.get("path_node_ids", [])
    if not isinstance(path_nodes, list) or not all(isinstance(n, str) for n in path_nodes):
        raise ApiValidationError("INVALID_PATH", "path_node_ids must be a list of strings.", 422)

    created = db.insert(
        "route_history",
        access_token=g.access_token,
        payload={
            "user_id": g.current_user_id,
            "source_location_id": source_id,
            "destination_location_id": dest_id,
            "algorithm": algorithm,
            "accessible_only": accessible_only,
            "distance_meters": float(distance),
            "estimated_time_seconds": float(est_time),
            "path_node_ids": path_nodes,
        },
    )
    return success_response({"history_entry": created}, status_code=201)


@personal_bp.delete("/history/<string:history_id>")
@require_auth
@limiter.limit(_rate_limit_personal_writes)
def delete_history(history_id: str):
    db = _get_db()
    if db is None:
        return error_response(
            "DATABASE_NOT_CONFIGURED",
            "Supabase database is not configured.",
            status_code=503,
        )
    clean_id = _validate_uuid(history_id)
    deleted = db.delete(
        "route_history",
        access_token=g.access_token,
        filters={"id": f"eq.{clean_id}", "user_id": f"eq.{g.current_user_id}"},
    )
    if not deleted:
        return error_response("RECORD_NOT_FOUND", "History entry not found.", status_code=404)
    return success_response({"deleted": deleted[0]})


# ============================================================
# USER PREFERENCES
# ============================================================
@personal_bp.get("/preferences")
@limiter.limit(_rate_limit_default)
@require_auth
def get_preferences():
    db = _get_db()
    if db is None:
        return error_response(
            "DATABASE_NOT_CONFIGURED",
            "Supabase database is not configured.",
            status_code=503,
        )
    rows = db.select(
        "user_preferences",
        access_token=g.access_token,
        filters={"user_id": f"eq.{g.current_user_id}"},
        limit=1,
    )
    if not rows:
        created = db.upsert(
            "user_preferences",
            access_token=g.access_token,
            payload={"user_id": g.current_user_id},
        )
        return success_response({"preferences": created})
    return success_response({"preferences": rows[0]})


@personal_bp.patch("/preferences")
@require_auth
@limiter.limit(_rate_limit_personal_writes)
def update_preferences():
    db = _get_db()
    if db is None:
        return error_response(
            "DATABASE_NOT_CONFIGURED",
            "Supabase database is not configured.",
            status_code=503,
        )
    body = get_json_body()
    updates: dict[str, Any] = {}

    if "theme" in body:
        if body["theme"] not in {"dark", "light", "system"}:
            raise ApiValidationError(
                "INVALID_THEME", "Theme must be 'dark', 'light', or 'system'.", 422
            )
        updates["theme"] = body["theme"]

    if "reduced_motion" in body:
        updates["reduced_motion"] = parse_bool(body, "reduced_motion")

    if "walking_speed_mps" in body:
        updates["walking_speed_mps"] = parse_walking_speed(
            body, field="walking_speed_mps"
        )

    if "accessible_only" in body:
        updates["accessible_only"] = parse_bool(body, "accessible_only")

    if "default_start_location_id" in body:
        loc_id = body["default_start_location_id"]
        if loc_id is not None:
            if not isinstance(loc_id, str) or not loc_id.strip():
                raise ApiValidationError(
                    "INVALID_LOCATION",
                    "default_start_location_id must be a non-empty string or null.",
                    422,
                )
            _require_location_exists(loc_id.strip(), "default_start_location_id")
            updates["default_start_location_id"] = loc_id.strip()
        else:
            updates["default_start_location_id"] = None

    if "preferred_route_type" in body:
        if body["preferred_route_type"] not in {"shortest", "accessible", "minimum_hops"}:
            raise ApiValidationError(
                "INVALID_ROUTE_TYPE",
                "preferred_route_type must be 'shortest', 'accessible', or 'minimum_hops'.",
                422,
            )
        updates["preferred_route_type"] = body["preferred_route_type"]

    if not updates:
        raise ApiValidationError(
            "EMPTY_UPDATE", "Provide at least one preference field to update.", 422
        )

    rows = db.update(
        "user_preferences",
        access_token=g.access_token,
        filters={"user_id": f"eq.{g.current_user_id}"},
        payload=updates,
    )
    if not rows:
        upserted = db.upsert(
            "user_preferences",
            access_token=g.access_token,
            payload={"user_id": g.current_user_id, **updates},
        )
        return success_response({"preferences": upserted})
    return success_response({"preferences": rows[0]})
