"""Algorithm execution and comparison Blueprints (BFS, DFS, Dijkstra)."""

from __future__ import annotations

from flask import Blueprint, current_app

from algorithms.bfs import bfs_shortest_hops
from algorithms.dfs import dfs_explore
from algorithms.dijkstra import dijkstra_shortest_path
from extensions import limiter
from middleware.request_validation import get_json_body
from routes.navigation_routes import _validate_graph_references
from services.instruction_service import build_route_payload
from utils.response_utils import error_response, success_response
from utils.validators import (
    parse_blocked_edges,
    parse_bool,
    parse_walking_speed,
    require_non_empty_str,
)

algorithm_bp = Blueprint("algorithms", __name__, url_prefix="/api/algorithms")


def _rate_limit_algorithms() -> str:
    return current_app.config.get("RATE_LIMIT_ALGORITHMS", "30 per minute")


def _rate_limit_algorithm_compare() -> str:
    return current_app.config.get("RATE_LIMIT_ALGORITHM_COMPARE", "10 per minute")


def _cap_trace(trace_events: list[dict] | None) -> tuple[list[dict], bool]:
    if not trace_events:
        return [], False
    max_events = int(current_app.config.get("MAX_TRACE_EVENTS", 2000))
    if len(trace_events) > max_events:
        return trace_events[:max_events], True
    return trace_events, False


def _run_single_algorithm(algo_key: str):
    nav_service = current_app.extensions.get("navigation_service")
    if nav_service is None:
        return error_response(
            "SERVICE_UNAVAILABLE", "Navigation engine unavailable.", status_code=503
        )

    body = get_json_body()
    source = require_non_empty_str(body, "source")
    destination = require_non_empty_str(body, "destination")
    accessible_only = parse_bool(body, "accessible_only", default=False)
    blocked_edges = parse_blocked_edges(body, "blocked_edges")
    walking_speed = parse_walking_speed(body)
    include_trace = parse_bool(body, "trace", default=True)

    ref_err = _validate_graph_references(nav_service, source, destination, blocked_edges)
    if ref_err is not None:
        return ref_err

    if algo_key == "bfs":
        result = bfs_shortest_hops(
            nav_service.graph,
            source,
            destination,
            accessible_only=accessible_only,
            blocked_edges=blocked_edges,
            walking_speed_mps=walking_speed,
            trace=include_trace,
        )
        purpose = "Minimum-edge (fewest hops) routing using a FIFO Queue."
        guarantees_shortest = False
    elif algo_key == "dfs":
        result = dfs_explore(
            nav_service.graph,
            source,
            destination,
            accessible_only=accessible_only,
            blocked_edges=blocked_edges,
            walking_speed_mps=walking_speed,
            trace=include_trace,
        )
        purpose = "Connectivity exploration using a LIFO Stack."
        guarantees_shortest = False
    else:
        result = dijkstra_shortest_path(
            nav_service.graph,
            source,
            destination,
            accessible_only=accessible_only,
            blocked_edges=blocked_edges,
            walking_speed_mps=walking_speed,
            trace=include_trace,
        )
        purpose = "Minimum walking distance routing using a min-heap Priority Queue."
        guarantees_shortest = True

    if not result.success:
        return error_response(
            "NO_ROUTE_FOUND",
            result.error or f"{result.algorithm} could not find a route.",
            status_code=200,
            meta={
                "algorithm": result.algorithm,
                "visited_nodes": result.visited_nodes,
                "nodes_explored": result.nodes_explored,
                "edges_examined": result.edges_examined,
                "execution_trace": result.execution_trace if include_trace else [],
                "reachable": False,
            },
        )

    payload = build_route_payload(nav_service, result, include_trace=include_trace)
    if include_trace and "execution_trace" in payload:
        capped, truncated = _cap_trace(payload["execution_trace"])
        payload["execution_trace"] = capped
        payload["trace_truncated"] = truncated
    payload["algorithm_purpose"] = purpose
    payload["guarantees_shortest_distance"] = guarantees_shortest
    return success_response(
        payload,
        meta={"dataset_type": result.dataset_type, "reachable": True},
    )


@algorithm_bp.post("/bfs")
@limiter.limit(_rate_limit_algorithms)
def run_bfs():
    """Execute BFS minimum-edge pathfinding with optional execution trace."""
    return _run_single_algorithm("bfs")


@algorithm_bp.post("/dfs")
@limiter.limit(_rate_limit_algorithms)
def run_dfs():
    """Execute iterative DFS traversal/pathfinding with optional execution trace."""
    return _run_single_algorithm("dfs")


@algorithm_bp.post("/dijkstra")
@limiter.limit(_rate_limit_algorithms)
def run_dijkstra():
    """Execute Dijkstra's shortest-distance algorithm with optional execution trace."""
    return _run_single_algorithm("dijkstra")


@algorithm_bp.post("/compare")
@limiter.limit(_rate_limit_algorithm_compare)
def compare_algorithms():
    """Run Dijkstra, BFS, and DFS on identical graph conditions and compare results."""
    nav_service = current_app.extensions.get("navigation_service")
    if nav_service is None:
        return error_response(
            "SERVICE_UNAVAILABLE", "Navigation engine unavailable.", status_code=503
        )

    body = get_json_body()
    source = require_non_empty_str(body, "source")
    destination = require_non_empty_str(body, "destination")
    accessible_only = parse_bool(body, "accessible_only", default=False)
    blocked_edges = parse_blocked_edges(body, "blocked_edges")
    walking_speed = parse_walking_speed(body)
    include_trace = parse_bool(body, "trace", default=False)

    ref_err = _validate_graph_references(nav_service, source, destination, blocked_edges)
    if ref_err is not None:
        return ref_err

    comparison = nav_service.compare_algorithms(
        source,
        destination,
        accessible_only=accessible_only,
        blocked_edges=blocked_edges,
        walking_speed_mps=walking_speed,
        trace=include_trace,
    )
    return success_response(
        comparison,
        meta={"dataset_type": nav_service.graph.dataset_type},
    )
