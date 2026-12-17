"""Route reconstruction, geometry assembly, and walking metric helpers."""

from __future__ import annotations

import math
from typing import TYPE_CHECKING

from algorithms.stack_ds import Stack

if TYPE_CHECKING:
    from algorithms.graph import WeightedGraph

DEFAULT_WALKING_SPEED_MPS = 1.4


def validate_walking_speed(walking_speed_mps: float) -> float:
    """Validate walking speed in meters per second."""
    if isinstance(walking_speed_mps, bool):
        raise ValueError("Walking speed cannot be a boolean.")
    try:
        speed = float(walking_speed_mps)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"Invalid walking speed: {walking_speed_mps!r}") from exc
    if math.isnan(speed) or math.isinf(speed) or speed <= 0:
        raise ValueError(
            f"Walking speed must be a finite positive number, got {walking_speed_mps!r}."
        )
    return speed


def reconstruct_path(
    source: str,
    destination: str,
    predecessors: dict[str, str],
    edge_used: dict[str, str],
) -> tuple[list[str], list[str]]:
    """Reconstruct ordered node path and edge IDs using a LIFO Stack."""
    if source == destination:
        return [source], []

    if destination not in predecessors:
        return [], []

    node_stack: Stack[str] = Stack()
    edge_stack: Stack[str] = Stack()

    cursor = destination
    visited_guard: set[str] = set()
    while cursor != source:
        if cursor in visited_guard or cursor not in predecessors:
            return [], []
        visited_guard.add(cursor)
        node_stack.push(cursor)
        edge_stack.push(edge_used[cursor])
        cursor = predecessors[cursor]

    node_stack.push(source)

    path: list[str] = []
    while not node_stack.is_empty():
        path.append(node_stack.pop())

    edge_ids: list[str] = []
    while not edge_stack.is_empty():
        edge_ids.append(edge_stack.pop())

    return path, edge_ids


def build_route_geometry(
    graph: WeightedGraph,
    path: list[str],
    edge_ids: list[str],
) -> list[list[float]]:
    """Build ordered route coordinates following edge geometry without duplicates."""
    if not path:
        return []

    if len(path) == 1:
        loc = graph.get_location(path[0])
        return [[loc.coordinates[0], loc.coordinates[1]]]

    coordinates: list[list[float]] = []

    def append_point(pt: tuple[float, float]) -> None:
        point_list = [float(pt[0]), float(pt[1])]
        if not coordinates or coordinates[-1] != point_list:
            coordinates.append(point_list)

    for index, edge_id in enumerate(edge_ids):
        u = path[index]
        v = path[index + 1]
        edge = graph.get_edge(edge_id)
        u_coord = graph.get_location(u).coordinates
        v_coord = graph.get_location(v).coordinates

        if edge.waypoints:
            if u == edge.source and v == edge.destination:
                segment_points = list(edge.waypoints)
            elif u == edge.destination and v == edge.source:
                segment_points = list(reversed(edge.waypoints))
            else:
                segment_points = [u_coord, v_coord]

            if segment_points[0] != u_coord:
                append_point(u_coord)
            for pt in segment_points:
                append_point(pt)
            if segment_points[-1] != v_coord:
                append_point(v_coord)
        else:
            append_point(u_coord)
            append_point(v_coord)

    return coordinates


def compute_route_metrics(
    graph: WeightedGraph,
    path: list[str],
    edge_ids: list[str],
    walking_speed_mps: float = DEFAULT_WALKING_SPEED_MPS,
) -> dict[str, float | int]:
    """Calculate total distance, estimated walking time, and segment counts."""
    speed = validate_walking_speed(walking_speed_mps)
    total_distance = sum(graph.get_edge(eid).distance for eid in edge_ids)
    return {
        "distance_meters": total_distance,
        "distance_km": total_distance / 1000.0,
        "estimated_time_seconds": total_distance / speed if total_distance > 0 else 0.0,
        "walking_speed_mps": speed,
        "intermediate_locations": max(0, len(path) - 2),
        "segment_count": len(edge_ids),
    }
