"""Dijkstra's shortest path algorithm using a custom min-heap PriorityQueue."""

from __future__ import annotations

import math
import time
from typing import Iterable

from algorithms.bfs import _validate_endpoints
from algorithms.execution_trace import ExecutionTracer
from algorithms.graph import WeightedGraph
from algorithms.priority_queue import PriorityQueue
from algorithms.route_reconstruction import (
    DEFAULT_WALKING_SPEED_MPS,
    build_route_geometry,
    compute_route_metrics,
    reconstruct_path,
    validate_walking_speed,
)
from models.route_result import RouteResult


def dijkstra_shortest_path(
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
    """Compute the minimum-distance walking route using Dijkstra's algorithm."""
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
            algorithm="Dijkstra",
            source=source,
            destination=destination,
            walking_speed_mps=speed,
            execution_time_ms=(time.perf_counter() - start_time) * 1000.0,
            error=error,
            dataset_type=graph.dataset_type,
            metadata={"objective": "minimum_distance"},
        )

    tracer.record("algorithm_started", current_node=source, updated_distance=0.0)

    if source == destination:
        coords = build_route_geometry(graph, [source], [])
        tracer.record("destination_reached", current_node=source, updated_distance=0.0)
        tracer.record("algorithm_completed", current_node=source)
        return RouteResult(
            success=True,
            algorithm="Dijkstra",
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
                "objective": "minimum_distance",
                "trace_truncated": tracer.truncated,
            },
        )

    distances: dict[str, float] = {
        loc.id: math.inf for loc in graph.get_all_nodes()
    }
    distances[source] = 0.0
    predecessors: dict[str, str] = {}
    edge_used: dict[str, str] = {}
    finalized: set[str] = set()
    visited_order: list[str] = []
    pq: PriorityQueue[str] = PriorityQueue()
    pq.insert(source, 0.0)
    edges_examined = 0

    while not pq.is_empty():
        current, current_dist = pq.extract_min()

        # Ignore stale heap entries where a shorter path was already finalized.
        if current in finalized or current_dist > distances[current]:
            continue

        tracer.record(
            "node_extracted",
            current_node=current,
            updated_distance=current_dist,
            structure_state={"heap_size": pq.size()},
        )

        finalized.add(current)
        visited_order.append(current)
        tracer.record(
            "node_visited",
            current_node=current,
            updated_distance=current_dist,
        )

        if current == destination:
            tracer.record(
                "destination_reached",
                current_node=current,
                updated_distance=current_dist,
            )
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

            if neighbor_id in finalized:
                continue

            candidate_dist = current_dist + edge.distance
            previous_dist = distances[neighbor_id]
            if candidate_dist < previous_dist:
                distances[neighbor_id] = candidate_dist
                predecessors[neighbor_id] = current
                edge_used[neighbor_id] = edge.id
                pq.insert(neighbor_id, candidate_dist)
                tracer.record(
                    "distance_updated",
                    current_node=current,
                    neighbor_node=neighbor_id,
                    edge_id=edge.id,
                    previous_distance=previous_dist,
                    updated_distance=candidate_dist,
                )
                tracer.record(
                    "predecessor_updated",
                    current_node=current,
                    neighbor_node=neighbor_id,
                    edge_id=edge.id,
                    updated_distance=candidate_dist,
                )

    if destination not in finalized or math.isinf(distances[destination]):
        tracer.record("algorithm_completed", current_node=source)
        reason = (
            f"No accessible route found from {source!r} to {destination!r}."
            if accessible_only
            else f"No route found from {source!r} to {destination!r}."
        )
        return RouteResult(
            success=False,
            algorithm="Dijkstra",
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
                "objective": "minimum_distance",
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
        algorithm="Dijkstra",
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
            "objective": "minimum_distance",
            "trace_truncated": tracer.truncated,
        },
    )
