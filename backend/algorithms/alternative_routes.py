"""Loopless K-shortest alternative routes using Yen's algorithm with Dijkstra."""

from __future__ import annotations

import time
from typing import Iterable

from algorithms.dijkstra import dijkstra_shortest_path
from algorithms.graph import WeightedGraph
from algorithms.priority_queue import PriorityQueue
from algorithms.route_reconstruction import (
    DEFAULT_WALKING_SPEED_MPS,
    build_route_geometry,
    compute_route_metrics,
    validate_walking_speed,
)
from models.route_result import RouteResult


def find_k_shortest_routes(
    graph: WeightedGraph,
    source: str,
    destination: str,
    *,
    k: int = 3,
    accessible_only: bool = False,
    blocked_edges: Iterable[str] | None = None,
    walking_speed_mps: float = DEFAULT_WALKING_SPEED_MPS,
) -> list[RouteResult]:
    """Discover up to k distinct loopless routes ranked by total walking distance."""
    if k < 1:
        raise ValueError("k must be at least 1.")

    speed = validate_walking_speed(walking_speed_mps)
    base_blocked_edges = set(blocked_edges) if blocked_edges else set()

    first = dijkstra_shortest_path(
        graph,
        source,
        destination,
        accessible_only=accessible_only,
        blocked_edges=base_blocked_edges,
        walking_speed_mps=speed,
        trace=False,
    )
    if not first.success:
        return []

    first.metadata["route_rank"] = 1
    first.metadata["route_label"] = "Shortest Route"
    accepted: list[RouteResult] = [first]
    seen_signatures: set[tuple[tuple[str, ...], tuple[str, ...]]] = {
        (tuple(first.path), tuple(first.edge_ids))
    }

    # PriorityQueue stores (total_path, total_edge_ids) keyed by total distance.
    candidates: PriorityQueue[tuple[list[str], list[str]]] = PriorityQueue()
    candidate_signatures: set[tuple[tuple[str, ...], tuple[str, ...]]] = set()

    for kth in range(1, k):
        prev_route = accepted[kth - 1]
        for idx in range(len(prev_route.path) - 1):
            t_start = time.perf_counter()
            spur_node = prev_route.path[idx]
            root_path = prev_route.path[: idx + 1]
            root_edges = prev_route.edge_ids[:idx]

            spur_blocked_edges = set(base_blocked_edges)
            spur_blocked_nodes: set[str] = set()

            for existing in accepted:
                if (
                    len(existing.path) > idx
                    and existing.path[: idx + 1] == root_path
                    and idx < len(existing.edge_ids)
                ):
                    spur_blocked_edges.add(existing.edge_ids[idx])

            for root_node in root_path[:-1]:
                spur_blocked_nodes.add(root_node)

            spur_result = dijkstra_shortest_path(
                graph,
                spur_node,
                destination,
                accessible_only=accessible_only,
                blocked_edges=spur_blocked_edges,
                blocked_nodes=spur_blocked_nodes,
                walking_speed_mps=speed,
                trace=False,
            )
            if not spur_result.success:
                continue

            total_path = root_path[:-1] + spur_result.path
            total_edges = root_edges + spur_result.edge_ids
            sig = (tuple(total_path), tuple(total_edges))

            if sig in seen_signatures or sig in candidate_signatures:
                continue
            # Extra looplessness check
            if len(set(total_path)) != len(total_path):
                continue

            total_distance = sum(
                graph.get_edge(eid).distance for eid in total_edges
            )
            candidate_signatures.add(sig)
            candidates.insert((total_path, total_edges), total_distance)
            _ = t_start

        if candidates.is_empty():
            break

        next_path, next_edges = candidates.extract_min()[0]
        next_sig = (tuple(next_path), tuple(next_edges))
        seen_signatures.add(next_sig)

        metrics = compute_route_metrics(graph, next_path, next_edges, speed)
        coords = build_route_geometry(graph, next_path, next_edges)
        rank = len(accepted) + 1
        label = (
            "First Alternative"
            if rank == 2
            else ("Second Alternative" if rank == 3 else f"Alternative {rank - 1}")
        )

        accepted.append(
            RouteResult(
                success=True,
                algorithm="Yen-Dijkstra",
                source=source,
                destination=destination,
                path=next_path,
                edge_ids=next_edges,
                distance_meters=float(metrics["distance_meters"]),
                distance_km=float(metrics["distance_km"]),
                estimated_time_seconds=float(metrics["estimated_time_seconds"]),
                walking_speed_mps=float(metrics["walking_speed_mps"]),
                intermediate_locations=int(metrics["intermediate_locations"]),
                segment_count=int(metrics["segment_count"]),
                route_coordinates=coords,
                visited_nodes=[],
                nodes_explored=0,
                edges_examined=0,
                execution_time_ms=0.0,
                dataset_type=graph.dataset_type,
                metadata={
                    "objective": "k_shortest_loopless",
                    "route_rank": rank,
                    "route_label": label,
                },
            )
        )

    return accepted
