"""Breadth-First Search (BFS) for minimum-edge campus navigation."""

from __future__ import annotations

import time
from typing import Iterable

from algorithms.execution_trace import ExecutionTracer
from algorithms.graph import WeightedGraph
from algorithms.queue_ds import Queue
from algorithms.route_reconstruction import (
    DEFAULT_WALKING_SPEED_MPS,
    build_route_geometry,
    compute_route_metrics,
    reconstruct_path,
    validate_walking_speed,
)
from models.route_result import RouteResult


def _validate_endpoints(
    graph: WeightedGraph,
    source: str,
    destination: str | None,
    accessible_only: bool,
    blocked_nodes: set[str] | None,
) -> str | None:
    """Validate source and optional destination nodes against graph state."""
    if not graph.has_location(source):
        return f"Invalid source location: {source!r}."
    src_loc = graph.get_location(source)
    if not src_loc.active or (blocked_nodes and source in blocked_nodes):
        return f"Source location {source!r} is currently inactive or blocked."
    if accessible_only and not src_loc.accessible:
        return f"Source location {source!r} is not marked accessible."

    if destination is not None:
        if not graph.has_location(destination):
            return f"Invalid destination location: {destination!r}."
        dst_loc = graph.get_location(destination)
        if not dst_loc.active or (blocked_nodes and destination in blocked_nodes):
            return f"Destination location {destination!r} is currently inactive or blocked."
        if accessible_only and not dst_loc.accessible:
            return f"Destination location {destination!r} is not marked accessible."
    return None


def bfs_shortest_hops(
    graph: WeightedGraph,
    source: str,
    destination: str,
    *,
    accessible_only: bool = False,
    blocked_edges: Iterable[str] | None = None,
    blocked_nodes: Iterable[str] | None = None,
    walking_speed_mps: float = DEFAULT_WALKING_SPEED_MPS,
    trace: bool = False,
    max_trace_events: int = 2000,
) -> RouteResult:
    """Find the minimum-edge (fewest hops) route between source and destination."""
    start_time = time.perf_counter()
    speed = validate_walking_speed(walking_speed_mps)
    blocked_edge_set = set(blocked_edges) if blocked_edges else set()
    blocked_node_set = set(blocked_nodes) if blocked_nodes else set()
    tracer = ExecutionTracer(enabled=trace, max_events=max_trace_events)

    error = _validate_endpoints(
        graph, source, destination, accessible_only, blocked_node_set
    )
    if error:
        return RouteResult(
            success=False,
            algorithm="BFS",
            source=source,
            destination=destination,
            walking_speed_mps=speed,
            execution_time_ms=(time.perf_counter() - start_time) * 1000.0,
            error=error,
            dataset_type=graph.dataset_type,
            metadata={"objective": "minimum_edges"},
        )

    tracer.record("algorithm_started", current_node=source)

    if source == destination:
        coords = build_route_geometry(graph, [source], [])
        tracer.record("destination_reached", current_node=source)
        tracer.record("algorithm_completed", current_node=source)
        return RouteResult(
            success=True,
            algorithm="BFS",
            source=source,
            destination=destination,
            path=[source],
            edge_ids=[],
            distance_meters=0.0,
            distance_km=0.0,
            estimated_time_seconds=0.0,
            walking_speed_mps=speed,
            intermediate_locations=0,
            segment_count=0,
            route_coordinates=coords,
            visited_nodes=[source],
            nodes_explored=1,
            edges_examined=0,
            execution_time_ms=(time.perf_counter() - start_time) * 1000.0,
            execution_trace=tracer.events,
            dataset_type=graph.dataset_type,
            metadata={
                "objective": "minimum_edges",
                "note": "BFS minimizes edge count (hops), not necessarily physical distance.",
                "trace_truncated": tracer.truncated,
            },
        )

    queue: Queue[str] = Queue()
    visited: set[str] = {source}
    visited_order: list[str] = []
    predecessors: dict[str, str] = {}
    edge_used: dict[str, str] = {}
    edges_examined = 0
    found = False

    queue.enqueue(source)
    tracer.record(
        "node_discovered",
        current_node=source,
        structure_state={"queue_size": queue.size()},
    )
    tracer.record(
        "node_enqueued",
        current_node=source,
        structure_state={"queue_size": queue.size()},
    )

    while not queue.is_empty():
        current = queue.dequeue()
        visited_order.append(current)
        tracer.record(
            "node_visited",
            current_node=current,
            structure_state={"queue_size": queue.size()},
        )

        if current == destination:
            found = True
            tracer.record("destination_reached", current_node=current)
            break

        for neighbor_id, edge in graph.get_raw_adjacency(current):
            edges_examined += 1
            tracer.record(
                "edge_examined",
                current_node=current,
                neighbor_node=neighbor_id,
                edge_id=edge.id,
            )

            neighbor_loc = graph.get_location(neighbor_id)
            if not neighbor_loc.active or neighbor_id in blocked_node_set:
                continue
            if edge.blocked or edge.id in blocked_edge_set:
                tracer.record(
                    "blocked_edge_ignored",
                    current_node=current,
                    neighbor_node=neighbor_id,
                    edge_id=edge.id,
                )
                continue
            if accessible_only and (
                not edge.is_accessible() or not neighbor_loc.accessible
            ):
                tracer.record(
                    "inaccessible_edge_ignored",
                    current_node=current,
                    neighbor_node=neighbor_id,
                    edge_id=edge.id,
                )
                continue

            if neighbor_id not in visited:
                visited.add(neighbor_id)
                predecessors[neighbor_id] = current
                edge_used[neighbor_id] = edge.id
                queue.enqueue(neighbor_id)
                tracer.record(
                    "node_discovered",
                    current_node=current,
                    neighbor_node=neighbor_id,
                    edge_id=edge.id,
                )
                tracer.record(
                    "predecessor_updated",
                    current_node=current,
                    neighbor_node=neighbor_id,
                    edge_id=edge.id,
                )
                tracer.record(
                    "node_enqueued",
                    current_node=neighbor_id,
                    structure_state={"queue_size": queue.size()},
                )
                if neighbor_id == destination:
                    found = True
                    visited_order.append(neighbor_id)
                    tracer.record("destination_reached", current_node=neighbor_id)
                    break

        if found:
            break

    if not found:
        tracer.record("algorithm_completed", current_node=source)
        reason = (
            f"No accessible route found from {source!r} to {destination!r}."
            if accessible_only
            else f"No route found from {source!r} to {destination!r}."
        )
        return RouteResult(
            success=False,
            algorithm="BFS",
            source=source,
            destination=destination,
            walking_speed_mps=speed,
            visited_nodes=visited_order,
            nodes_explored=len(visited_order),
            edges_examined=edges_examined,
            execution_time_ms=(time.perf_counter() - start_time) * 1000.0,
            execution_trace=tracer.events,
            error=reason,
            dataset_type=graph.dataset_type,
            metadata={
                "objective": "minimum_edges",
                "trace_truncated": tracer.truncated,
            },
        )

    path, edge_ids = reconstruct_path(source, destination, predecessors, edge_used)
    tracer.record("path_reconstructed", current_node=destination)
    tracer.record("algorithm_completed", current_node=destination)

    metrics = compute_route_metrics(graph, path, edge_ids, speed)
    coords = build_route_geometry(graph, path, edge_ids)

    return RouteResult(
        success=True,
        algorithm="BFS",
        source=source,
        destination=destination,
        path=path,
        edge_ids=edge_ids,
        distance_meters=float(metrics["distance_meters"]),
        distance_km=float(metrics["distance_km"]),
        estimated_time_seconds=float(metrics["estimated_time_seconds"]),
        walking_speed_mps=float(metrics["walking_speed_mps"]),
        intermediate_locations=int(metrics["intermediate_locations"]),
        segment_count=int(metrics["segment_count"]),
        route_coordinates=coords,
        visited_nodes=visited_order,
        nodes_explored=len(visited_order),
        edges_examined=edges_examined,
        execution_time_ms=(time.perf_counter() - start_time) * 1000.0,
        execution_trace=tracer.events,
        dataset_type=graph.dataset_type,
        metadata={
            "objective": "minimum_edges",
            "note": "BFS minimizes edge count (hops), not necessarily physical distance.",
            "trace_truncated": tracer.truncated,
        },
    )


def bfs_reachable_locations(
    graph: WeightedGraph,
    source: str,
    *,
    accessible_only: bool = False,
    blocked_edges: Iterable[str] | None = None,
    blocked_nodes: Iterable[str] | None = None,
) -> list[str]:
    """Return all location IDs reachable from source using BFS."""
    blocked_edge_set = set(blocked_edges) if blocked_edges else set()
    blocked_node_set = set(blocked_nodes) if blocked_nodes else set()

    if _validate_endpoints(graph, source, None, accessible_only, blocked_node_set):
        return []

    queue: Queue[str] = Queue()
    visited: set[str] = {source}
    reachable: list[str] = []
    queue.enqueue(source)

    while not queue.is_empty():
        current = queue.dequeue()
        reachable.append(current)
        for neighbor_id, _ in graph.get_neighbors(
            current,
            accessible_only=accessible_only,
            blocked_edges=blocked_edge_set,
            blocked_nodes=blocked_node_set,
        ):
            if neighbor_id not in visited:
                visited.add(neighbor_id)
                queue.enqueue(neighbor_id)
    return reachable
