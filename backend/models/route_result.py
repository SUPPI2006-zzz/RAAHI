"""Standardized JSON-serializable route result model."""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Any


def _safe_float(value: float, fallback: float = 0.0) -> float:
    """Ensure float values are finite and JSON-safe."""
    if not isinstance(value, (int, float)) or math.isnan(value) or math.isinf(value):
        return fallback
    return float(value)


@dataclass
class RouteResult:
    """Standardized response object returned by pathfinding algorithms."""

    success: bool
    algorithm: str
    source: str
    destination: str
    path: list[str] = field(default_factory=list)
    edge_ids: list[str] = field(default_factory=list)
    distance_meters: float = 0.0
    distance_km: float = 0.0
    estimated_time_seconds: float = 0.0
    is_time_estimate: bool = True
    walking_speed_mps: float = 1.4
    intermediate_locations: int = 0
    segment_count: int = 0
    route_coordinates: list[list[float]] = field(default_factory=list)
    visited_nodes: list[str] = field(default_factory=list)
    nodes_explored: int = 0
    edges_examined: int = 0
    execution_time_ms: float = 0.0
    execution_trace: list[dict[str, Any]] = field(default_factory=list)
    error: str | None = None
    dataset_type: str = "demonstration"
    metadata: dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        """Convert RouteResult to a strictly JSON-serializable dictionary."""
        return {
            "success": self.success,
            "algorithm": self.algorithm,
            "source": self.source,
            "destination": self.destination,
            "path": list(self.path),
            "edge_ids": list(self.edge_ids),
            "distance_meters": round(_safe_float(self.distance_meters), 2),
            "distance_km": round(_safe_float(self.distance_km), 4),
            "estimated_time_seconds": round(
                _safe_float(self.estimated_time_seconds), 2
            ),
            "is_time_estimate": self.is_time_estimate,
            "walking_speed_mps": round(_safe_float(self.walking_speed_mps, 1.4), 2),
            "intermediate_locations": self.intermediate_locations,
            "segment_count": self.segment_count,
            "route_coordinates": [
                [_safe_float(pt[0]), _safe_float(pt[1])]
                for pt in self.route_coordinates
            ],
            "visited_nodes": list(self.visited_nodes),
            "nodes_explored": self.nodes_explored,
            "edges_examined": self.edges_examined,
            "execution_time_ms": round(_safe_float(self.execution_time_ms), 4),
            "execution_trace": list(self.execution_trace),
            "error": self.error,
            "dataset_type": self.dataset_type,
            "metadata": dict(self.metadata),
        }
