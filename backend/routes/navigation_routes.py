"""Route calculation Blueprints (shortest, alternatives, accessible, recalculate)."""

from __future__ import annotations

from flask import Blueprint, current_app

from extensions import limiter
from middleware.request_validation import get_json_body
from services.instruction_service import build_route_payload
from utils.response_utils import error_response, success_response
from utils.validators import (
    ApiValidationError,
    parse_blocked_edges,
    parse_bool,
    parse_positive_int,
    parse_walking_speed,
    require_non_empty_str,
)

navigation_bp = Blueprint("navigation", __name__, url_prefix="/api/routes")


def _rate_limit_routes() -> str:
    return current_app.config.get("RATE_LIMIT_ROUTES", "45 per minute")


def _rate_limit_alternatives() -> str:
    return current_app.config.get("RATE_LIMIT_ALTERNATIVES", "30 per minute")


def _validate_graph_references(nav_service, source: str, destination: str, blocked_edges: list[str]):
    if not nav_service.graph.has_location(source):
        return error_response(
            "LOCATION_NOT_FOUND",
            f"Source location '{source}' does not exist.",
            status_code=404,
        )
    if not nav_service.graph.has_location(destination):
        return error_response(
            "LOCATION_NOT_FOUND",
            f"Destination location '{destination}' does not exist.",
            status_code=404,
        )
    unknown_edges = [
        eid for eid in blocked_edges if eid not in {e.id for e in nav_service.graph.get_all_edges()}
    ]
    if unknown_edges:
        raise ApiValidationError(
            "INVALID_BLOCKED_EDGE",
            f"Unknown pathway edge IDs: {', '.join(unknown_edges)}.",
            422,
        )
    return None


@navigation_bp.post("/shortest")
@limiter.limit(_rate_limit_routes)
def shortest_route():
    """Calculate the shortest walking-distance route using Dijkstra's algorithm."""
    nav_service = current_app.extensions.get("navigation_service")
    if nav_service is None:
        return error_response(
            "SERVICE_UNAVAILABLE", "Navigation engine unavailable.", status_code=503
        )

    body = get_json_body()
    source = require_non_empty_str(body, "source")
    destination = require_non_empty_str(body, "destination")
    accessible_only = parse_bool(body, "accessible_only", default=False)
    walking_speed = parse_walking_speed(body)
    include_trace = parse_bool(body, "trace", default=False)

    ref_err = _validate_graph_references(nav_service, source, destination, [])
    if ref_err is not None:
        return ref_err

    result = nav_service.find_shortest_route(
        source,
        destination,
        accessible_only=accessible_only,
        walking_speed_mps=walking_speed,
        trace=include_trace,
    )
    if not result.success:
        code = "NO_ACCESSIBLE_ROUTE" if accessible_only else "NO_ROUTE_FOUND"
        return error_response(
            code,
            result.error or "No route found between the selected locations.",
            status_code=200,
            meta={"dataset_type": result.dataset_type, "reachable": False},
        )

    payload = build_route_payload(nav_service, result, include_trace=include_trace)
    return success_response(
        payload,
        meta={"dataset_type": result.dataset_type, "reachable": True},
    )


@navigation_bp.post("/alternatives")
@limiter.limit(_rate_limit_alternatives)
def alternative_routes():
    """Discover up to k distinct loopless alternative routes using Yen's algorithm."""
    nav_service = current_app.extensions.get("navigation_service")
    if nav_service is None:
        return error_response(
            "SERVICE_UNAVAILABLE", "Navigation engine unavailable.", status_code=503
        )

    body = get_json_body()
    source = require_non_empty_str(body, "source")
    destination = require_non_empty_str(body, "destination")
    k = parse_positive_int(body, "k", default=3, minimum=1, maximum=3)
    accessible_only = parse_bool(body, "accessible_only", default=False)
    walking_speed = parse_walking_speed(body)

    ref_err = _validate_graph_references(nav_service, source, destination, [])
    if ref_err is not None:
        return ref_err

    routes = nav_service.find_alternative_routes(
        source,
        destination,
        k=k,
        accessible_only=accessible_only,
        walking_speed_mps=walking_speed,
    )
    if not routes:
        code = "NO_ACCESSIBLE_ROUTE" if accessible_only else "NO_ROUTE_FOUND"
        return error_response(
            code,
            f"No routes found from '{source}' to '{destination}'.",
            status_code=200,
            meta={"dataset_type": nav_service.graph.dataset_type, "reachable": False},
        )

    base_dist = routes[0].distance_meters
    base_time = routes[0].estimated_time_seconds

    formatted_routes = []
    for route in routes:
        item = build_route_payload(nav_service, route, include_trace=False)
        item["rank"] = route.metadata.get("route_rank")
        item["route_type"] = route.metadata.get("route_label")
        item["additional_distance_meters"] = round(route.distance_meters - base_dist, 2)
        item["additional_time_seconds"] = round(
            route.estimated_time_seconds - base_time, 2
        )
        formatted_routes.append(item)

    return success_response(
        {
            "source": source,
            "destination": destination,
            "requested_k": k,
            "returned_count": len(formatted_routes),
            "routes": formatted_routes,
        },
        meta={"dataset_type": nav_service.graph.dataset_type, "reachable": True},
    )


@navigation_bp.post("/accessible")
@limiter.limit(_rate_limit_routes)
def accessible_route():
    """Calculate a strictly verified accessible route excluding stairs and unverified paths."""
    nav_service = current_app.extensions.get("navigation_service")
    if nav_service is None:
        return error_response(
            "SERVICE_UNAVAILABLE", "Navigation engine unavailable.", status_code=503
        )

    body = get_json_body()
    source = require_non_empty_str(body, "source")
    destination = require_non_empty_str(body, "destination")
    walking_speed = parse_walking_speed(body)
    include_trace = parse_bool(body, "trace", default=False)

    ref_err = _validate_graph_references(nav_service, source, destination, [])
    if ref_err is not None:
        return ref_err

    result = nav_service.find_shortest_route(
        source,
        destination,
        accessible_only=True,
        walking_speed_mps=walking_speed,
        trace=include_trace,
    )
    if not result.success:
        return error_response(
            "NO_ACCESSIBLE_ROUTE",
            result.error
            or f"No verified accessible route found from '{source}' to '{destination}'.",
            status_code=200,
            meta={
                "dataset_type": result.dataset_type,
                "accessible_only": True,
                "reachable": False,
            },
        )

    payload = build_route_payload(nav_service, result, include_trace=include_trace)
    payload["accessible_only"] = True
    return success_response(
        payload,
        meta={
            "dataset_type": result.dataset_type,
            "accessible_only": True,
            "reachable": True,
        },
    )


@navigation_bp.post("/recalculate")
@limiter.limit(_rate_limit_routes)
def recalculate_route():
    """Recalculate shortest route with per-request temporary blocked edges."""
    nav_service = current_app.extensions.get("navigation_service")
    if nav_service is None:
        return error_response(
            "SERVICE_UNAVAILABLE", "Navigation engine unavailable.", status_code=503
        )

    body = get_json_body()
    source = require_non_empty_str(body, "source")
    destination = require_non_empty_str(body, "destination")
    blocked_edges = parse_blocked_edges(body, "blocked_edges")
    accessible_only = parse_bool(body, "accessible_only", default=False)
    walking_speed = parse_walking_speed(body)
    include_trace = parse_bool(body, "trace", default=False)

    ref_err = _validate_graph_references(nav_service, source, destination, blocked_edges)
    if ref_err is not None:
        return ref_err

    result = nav_service.find_shortest_route(
        source,
        destination,
        accessible_only=accessible_only,
        blocked_edges=blocked_edges,
        walking_speed_mps=walking_speed,
        trace=include_trace,
    )
    if not result.success:
        return error_response(
            "NO_ROUTE_FOUND",
            result.error or "No available route after excluding blocked pathways.",
            status_code=200,
            meta={
                "dataset_type": result.dataset_type,
                "excluded_edges": blocked_edges,
                "reachable": False,
            },
        )

    payload = build_route_payload(nav_service, result, include_trace=include_trace)
    payload["excluded_edges"] = blocked_edges
    return success_response(
        payload,
        meta={
            "dataset_type": result.dataset_type,
            "excluded_edges": blocked_edges,
            "reachable": True,
        },
    )
