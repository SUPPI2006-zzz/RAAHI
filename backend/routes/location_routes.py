"""Campus location and intelligent search Blueprints."""

from __future__ import annotations

from flask import Blueprint, current_app, request

from extensions import limiter
from utils.response_utils import error_response, success_response
from utils.validators import ApiValidationError, parse_query_bool

location_bp = Blueprint("locations", __name__, url_prefix="/api")

# Common campus abbreviations / synonyms mapped to location IDs or keywords
_LOCATION_ALIASES: dict[str, list[str]] = {
    "cse": ["cse_dept", "computer science"],
    "ece": ["ece_dept", "electronics"],
    "mech": ["mech_dept", "mechanical"],
    "civil": ["civil_dept"],
    "aids": ["aids_dept", "ai and data science"],
    "ai": ["aids_dept", "ai and data science"],
    "ds": ["aids_dept", "data science"],
    "sac": ["student_activity_centre"],
    "canteen": ["cafeteria"],
    "food": ["cafeteria"],
    "admin": ["admin_block", "administration"],
    "library": ["central_library"],
    "lib": ["central_library"],
    "parking": ["parking_area"],
    "lab": ["computer_lab"],
    "med": ["medical_room"],
    "clinic": ["medical_room"],
    "bus": ["bus_stop"],
    "gate": ["main_gate"],
    "exam": ["exam_block"],
    "sports": ["sports_ground", "basketball_court"],
}


def _rate_limit_locations() -> str:
    return current_app.config.get("RATE_LIMIT_LOCATIONS", "90 per minute")


def _rate_limit_search() -> str:
    return current_app.config.get("RATE_LIMIT_SEARCH", "60 per minute")


@location_bp.get("/locations")
@limiter.limit(_rate_limit_locations)
def list_locations():
    """Return campus locations with optional category, accessibility, and availability filters."""
    nav_service = current_app.extensions.get("navigation_service")
    if nav_service is None:
        return error_response(
            "SERVICE_UNAVAILABLE", "Navigation engine unavailable.", status_code=503
        )

    category = request.args.get("category")
    accessible = parse_query_bool(request.args.get("accessible"), "accessible")
    available = parse_query_bool(request.args.get("available"), "available")
    include_intersections = parse_query_bool(
        request.args.get("include_intersections"), "include_intersections"
    )
    show_intersections = bool(include_intersections)

    locations = []
    for loc in nav_service.graph.get_all_nodes():
        if not show_intersections and loc.node_type == "intersection":
            continue
        if category and loc.category.lower() != category.strip().lower():
            continue
        if accessible is not None and loc.accessible is not accessible:
            continue
        if available is not None and loc.active is not available:
            continue
        locations.append(loc.to_dict())

    return success_response(
        {"locations": locations, "count": len(locations)},
        meta={"dataset_type": nav_service.graph.dataset_type},
    )


@location_bp.get("/locations/categories")
@limiter.limit(_rate_limit_locations)
def list_categories():
    """Return distinct campus location categories with counts."""
    nav_service = current_app.extensions.get("navigation_service")
    if nav_service is None:
        return error_response(
            "SERVICE_UNAVAILABLE", "Navigation engine unavailable.", status_code=503
        )

    include_intersections = bool(
        parse_query_bool(
            request.args.get("include_intersections"), "include_intersections"
        )
    )
    counts: dict[str, int] = {}
    for loc in nav_service.graph.get_all_nodes():
        if not include_intersections and loc.node_type == "intersection":
            continue
        counts[loc.category] = counts.get(loc.category, 0) + 1

    categories = [
        {"category": cat, "count": counts[cat]} for cat in sorted(counts.keys())
    ]
    return success_response({"categories": categories, "count": len(categories)})


@location_bp.get("/locations/<string:location_id>")
@limiter.limit(_rate_limit_locations)
def get_location(location_id: str):
    """Return full details for a single campus location by ID."""
    nav_service = current_app.extensions.get("navigation_service")
    if nav_service is None:
        return error_response(
            "SERVICE_UNAVAILABLE", "Navigation engine unavailable.", status_code=503
        )

    if not nav_service.graph.has_location(location_id):
        return error_response(
            "LOCATION_NOT_FOUND",
            f"Location '{location_id}' does not exist.",
            status_code=404,
        )

    loc = nav_service.graph.get_location(location_id).to_dict()
    neighbors = [
        {"neighbor_id": nbr_id, "edge_id": edge.id, "distance": edge.distance}
        for nbr_id, edge in nav_service.graph.get_raw_adjacency(location_id)
    ]
    loc["connections"] = neighbors
    return success_response({"location": loc})


@location_bp.get("/search")
@limiter.limit(_rate_limit_search)
def search_locations():
    """Intelligent case-insensitive campus location search with abbreviation support."""
    nav_service = current_app.extensions.get("navigation_service")
    if nav_service is None:
        return error_response(
            "SERVICE_UNAVAILABLE", "Navigation engine unavailable.", status_code=503
        )

    raw_q = request.args.get("q", "")
    if len(raw_q) > 100:
        raise ApiValidationError(
            "QUERY_TOO_LONG",
            "Search query must not exceed 100 characters.",
            422,
        )

    normalized_q = " ".join(raw_q.strip().lower().split())
    limit_raw = request.args.get("limit", "15")
    try:
        limit = int(limit_raw)
    except ValueError as exc:
        raise ApiValidationError(
            "INVALID_LIMIT", "Query parameter 'limit' must be an integer.", 422
        ) from exc
    if limit < 1 or limit > 50:
        raise ApiValidationError(
            "INVALID_LIMIT", "Query parameter 'limit' must be between 1 and 50.", 422
        )

    include_intersections = bool(
        parse_query_bool(
            request.args.get("include_intersections"), "include_intersections"
        )
    )

    if not normalized_q:
        return success_response(
            {"query": "", "results": [], "count": 0},
            meta={"dataset_type": nav_service.graph.dataset_type},
        )

    alias_targets = set(_LOCATION_ALIASES.get(normalized_q, []))
    scored: list[tuple[int, str, dict]] = []

    for loc in nav_service.graph.get_all_nodes():
        if not loc.active:
            continue
        if not include_intersections and loc.node_type == "intersection":
            continue

        loc_id_l = loc.id.lower()
        name_l = loc.name.lower()
        cat_l = loc.category.lower()
        bldg_l = (loc.building_id or "").lower()
        desc_l = loc.description.lower()

        score: int | None = None
        if normalized_q in {loc_id_l, name_l, bldg_l}:
            score = 0
        elif loc_id_l in alias_targets or any(t in name_l for t in alias_targets):
            score = 1
        elif name_l.startswith(normalized_q) or loc_id_l.startswith(normalized_q):
            score = 2
        elif normalized_q in name_l or normalized_q in loc_id_l:
            score = 3
        elif normalized_q in cat_l or normalized_q in bldg_l:
            score = 4
        elif normalized_q in desc_l:
            score = 5

        if score is not None:
            scored.append((score, loc.name, loc.to_dict()))

    scored.sort(key=lambda item: (item[0], item[1]))
    results = [item[2] for item in scored[:limit]]

    return success_response(
        {"query": normalized_q, "results": results, "count": len(results)},
        meta={"limit": limit, "dataset_type": nav_service.graph.dataset_type},
    )
