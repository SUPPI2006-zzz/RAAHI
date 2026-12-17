"""Iterative Depth-First Search (DFS) for campus connectivity and traversal."""

from __future__ import annotations

import time
from typing import Iterable

from algorithms.bfs import _validate_endpoints
from algorithms.execution_trace import ExecutionTracer
from algorithms.graph import WeightedGraph
from algorithms.route_reconstruction import (
    DEFAULT_WALKING_SPEED_MPS,
    build_route_geometry,
    compute_route_metrics,
    reconstruct_path,
    validate_walking_speed,
)
from algorithms.stack_ds import Stack
from models.route_result import RouteResult


def dfs_explore(
    graph: WeightedGraph,
    source: str,
    destination: str | None = None,
    *,
    accessible_only: bool = False,
    blocked_edges: Iterable[str] | None = None,
    blocked_nodes: Iterable[str] | None = None,
    walking_speed_mps: float = DEFAULT_WALKING_SPEED_MPS,
    trace: bool = False,
    max_trace_events: int = 2000,
) -> RouteResult:
    """Perform iterative DFS using a Stack to explore connectivity or find a valid path."""
    start_time = time.perf_counter()
    speed = validate_walking_speed(walking_speed_mps)
    blocked_edge_set = set(blocked_edges) if blocked_edges else set()
    blocked_node_set = set(blocked_nodes) if blocked_nodes else set()
    tracer = ExecutionTracer(enabled=trace, max_events=max_trace_events)

    target_label = destination if destination is not None else source
    error = _validate_endpoints(
        graph, source, destination, accessible_only, blocked_node_set
    )
    if error:
        return RouteResult(
            success=False,
            algorithm="DFS",
            source=source,
            destination=target_label,
            walking_speed_mps=speed,
            execution_time_ms=(time.perf_counter() - start_time) * 1000.0,
            error=error,
            dataset_type=graph.dataset_type,
            metadata={"guarantees_shortest_path": False},
        )

    tracer.record("algorithm_started", current_node=source)

    if destination is not None and source == destination:
        coords = build_route_geometry(graph, [source], [])
        tracer.record("destination_reached", current_node=source)
        tracer.record("algorithm_completed", current_node=source)
        return RouteResult(
            success=True,
            algorithm="DFS",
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
                "guarantees_shortest_path": False,
                "trace_truncated": tracer.truncated,
            },
        )

    stack: Stack[str] = Stack()
    visited: set[str] = set()
    visited_order: list[str] = []
    predecessors: dict[str, str] = {}
    edge_used: dict[str, str] = {}
    edges_examined = 0
    found = False

    stack.push(source)
    tracer.record(
        "node_pushed",
        current_node=source,
        structure_state={"stack_size": stack.size()},
    )

    while not stack.is_empty():
        current = stack.pop()
        if current in visited:
            continue

        visited.add(current)
        visited_order.append(current)
        tracer.record(
            "node_visited",
            current_node=current,
            structure_state={"stack_size": stack.size()},
        )

        if destination is not None and current == destination:
            found = True
            tracer.record("destination_reached", current_node=current)
            break

        raw_neighbors = graph.get_raw_adjacency(current)
        # Push in reverse order so the first neighbor in adjacency order is popped first.
        for neighbor_id, edge in reversed(raw_neighbors):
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
                predecessors[neighbor_id] = current
                edge_used[neighbor_id] = edge.id
                stack.push(neighbor_id)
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
                    "node_pushed",
                    current_node=neighbor_id,
                    structure_state={"stack_size": stack.size()},
                )

    if destination is None:
        tracer.record("algorithm_completed", current_node=source)
        return RouteResult(
            success=True,
            algorithm="DFS",
            source=source,
            destination=source,
            path=visited_order,
            edge_ids=[],
            walking_speed_mps=speed,
            visited_nodes=visited_order,
            nodes_explored=len(visited_order),
            edges_examined=edges_examined,
            execution_time_ms=(time.perf_counter() - start_time) * 1000.0,
            execution_trace=tracer.events,
            dataset_type=graph.dataset_type,
            metadata={
                "mode": "connectivity_exploration",
                "guarantees_shortest_path": False,
                "reachable_count": len(visited_order),
                "trace_truncated": tracer.truncated,
            },
        )

    if not found:
        tracer.record("algorithm_completed", current_node=source)
        reason = (
            f"No accessible route found from {source!r} to {destination!r}."
            if accessible_only
            else f"Destination {destination!r} is unreachable from {source!r}."
        )
        return RouteResult(
            success=False,
            algorithm="DFS",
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
                "guarantees_shortest_path": False,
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
        algorithm="DFS",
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
            "guarantees_shortest_path": False,
            "note": "DFS explores connectivity and returns a valid path, not necessarily the shortest.",
            "trace_truncated": tracer.truncated,
        },
    )
