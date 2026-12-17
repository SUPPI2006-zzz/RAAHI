"""Geometry-based navigation instruction and route payload builders."""

from __future__ import annotations

import math
from typing import Any

from models.route_result import RouteResult
from services.navigation_service import NavigationService


def _turn_direction(
    p_prev: tuple[float, float],
    p_curr: tuple[float, float],
    p_next: tuple[float, float],
) -> str | None:
    """Compute geometric turn direction from three 2D coordinates."""
    v1x = p_curr[0] - p_prev[0]
    v1y = p_curr[1] - p_prev[1]
    v2x = p_next[0] - p_curr[0]
    v2y = p_next[1] - p_curr[1]

    len1 = math.hypot(v1x, v1y)
    len2 = math.hypot(v2x, v2y)
    if len1 == 0.0 or len2 == 0.0:
        return None

    cross = v1x * v2y - v1y * v2x
    dot = v1x * v2x + v1y * v2y
    angle_deg = math.degrees(math.atan2(cross, dot))

    if abs(angle_deg) <= 22.5:
        return "Continue straight"
    if 22.5 < angle_deg < 157.5:
        return "Turn left"
    if -157.5 < angle_deg < -22.5:
        return "Turn right"
    return "Turn around"


def generate_navigation_instructions(
    service: NavigationService,
    result: RouteResult,
) -> list[dict[str, Any]]:
    """Generate ordered step-by-step walking instructions from route geometry."""
    if not result.success or not result.path:
        return []

    graph = service.graph
    path = result.path
    edge_ids = result.edge_ids

    if len(path) == 1:
        loc = graph.get_location(path[0])
        return [
            {
                "step": 1,
                "action": "arrive",
                "text": f"You are already at {loc.name}.",
                "location_id": loc.id,
                "location_name": loc.name,
                "edge_id": None,
                "distance_meters": 0.0,
                "pathway_type": None,
            }
        ]

    start_loc = graph.get_location(path[0])
    instructions: list[dict[str, Any]] = [
        {
            "step": 1,
            "action": "start",
            "text": f"Start at {start_loc.name}.",
            "location_id": start_loc.id,
            "location_name": start_loc.name,
            "edge_id": None,
            "distance_meters": 0.0,
            "pathway_type": None,
        }
    ]

    for idx, edge_id in enumerate(edge_ids):
        from_id = path[idx]
        to_id = path[idx + 1]
        to_loc = graph.get_location(to_id)
        edge = graph.get_edge(edge_id)

        action_verb = "Continue towards"
        if idx > 0:
            prev_coords = graph.get_location(path[idx - 1]).coordinates
            curr_coords = graph.get_location(from_id).coordinates
            next_coords = to_loc.coordinates
            turn = _turn_direction(prev_coords, curr_coords, next_coords)
            if turn == "Turn left":
                action_verb = "Turn left towards"
            elif turn == "Turn right":
                action_verb = "Turn right towards"
            elif turn == "Turn around":
                action_verb = "Turn around towards"
            elif turn == "Continue straight":
                action_verb = "Continue straight towards"

        is_final = idx == len(edge_ids) - 1
        dist_label = f"{round(edge.distance, 1):g} m"
        if is_final:
            text = f"{action_verb} {to_loc.name} ({dist_label}) and arrive at {to_loc.name}."
            action = "arrive"
        else:
            text = f"{action_verb} {to_loc.name} ({dist_label})."
            action = "walk"

        instructions.append(
            {
                "step": len(instructions) + 1,
                "action": action,
                "text": text,
                "from_location_id": from_id,
                "location_id": to_id,
                "location_name": to_loc.name,
                "edge_id": edge.id,
                "distance_meters": round(edge.distance, 2),
                "pathway_type": edge.pathway_type,
                "accessible": edge.accessible,
            }
        )

    return instructions


def build_route_payload(
    service: NavigationService,
    result: RouteResult,
    *,
    include_trace: bool = False,
) -> dict[str, Any]:
    """Build a complete, JSON-safe API payload from a RouteResult."""
    data = result.to_dict()
    if not include_trace:
        data["execution_trace"] = []

    building_names = [
        service.graph.get_location(node_id).name
        for node_id in result.path
        if service.graph.has_location(node_id)
    ]

    data["building_names"] = building_names
    data["connections_count"] = result.segment_count
    data["instructions"] = generate_navigation_instructions(service, result)
    data["disclaimer"] = service.disclaimer
    return data
