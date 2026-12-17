"""Edge model representing a campus pathway between two locations."""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Any


def validate_distance(distance: Any) -> float:
    """Validate that a pathway distance is a finite non-negative number."""
    if isinstance(distance, bool):
        raise ValueError("Edge distance cannot be a boolean.")
    try:
        value = float(distance)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"Invalid edge distance: {distance!r}") from exc
    if math.isnan(value) or math.isinf(value):
        raise ValueError(f"Edge distance must be finite, got {distance!r}.")
    if value < 0:
        raise ValueError(f"Edge distance cannot be negative, got {value}.")
    return value


@dataclass
class Edge:
    """Represents a directed or bidirectional campus pathway segment."""

    id: str
    source: str
    destination: str
    distance: float
    pathway_type: str = "walkway"
    bidirectional: bool = True
    blocked: bool = False
    accessible: bool | None = True
    waypoints: list[tuple[float, float]] = field(default_factory=list)

    def __post_init__(self) -> None:
        if not isinstance(self.id, str) or not self.id.strip():
            raise ValueError("Edge id must be a non-empty string.")
        if not isinstance(self.source, str) or not self.source.strip():
            raise ValueError("Edge source must be a non-empty string.")
        if not isinstance(self.destination, str) or not self.destination.strip():
            raise ValueError("Edge destination must be a non-empty string.")
        self.distance = validate_distance(self.distance)

        validated_waypoints: list[tuple[float, float]] = []
        for point in self.waypoints:
            if not isinstance(point, (tuple, list)) or len(point) != 2:
                raise ValueError("Each waypoint must be a 2-element (x, y) pair.")
            px, py = point
            if isinstance(px, bool) or isinstance(py, bool):
                raise ValueError("Waypoint coordinates must be numeric.")
            fpx, fpy = float(px), float(py)
            if not (math.isfinite(fpx) and math.isfinite(fpy)):
                raise ValueError("Waypoint coordinates must be finite.")
            validated_waypoints.append((fpx, fpy))
        self.waypoints = validated_waypoints

    def is_accessible(self) -> bool:
        """Return True only when pathway is explicitly verified accessible."""
        if self.accessible is not True:
            return False
        if self.pathway_type in {"stairs", "inaccessible_shortcut", "restricted"}:
            return False
        return True

    def to_dict(self) -> dict[str, Any]:
        """Serialize edge to a JSON-safe dictionary."""
        return {
            "id": self.id,
            "source": self.source,
            "destination": self.destination,
            "distance": self.distance,
            "pathway_type": self.pathway_type,
            "bidirectional": self.bidirectional,
            "blocked": self.blocked,
            "accessible": self.accessible,
            "waypoints": [[p[0], p[1]] for p in self.waypoints],
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> Edge:
        """Create an Edge instance from a dictionary."""
        raw_waypoints = data.get("waypoints", [])
        return cls(
            id=data["id"],
            source=data["source"],
            destination=data["destination"],
            distance=data["distance"],
            pathway_type=data.get("pathway_type", "walkway"),
            bidirectional=bool(data.get("bidirectional", True)),
            blocked=bool(data.get("blocked", False)),
            accessible=data.get("accessible", True),
            waypoints=[(p[0], p[1]) for p in raw_waypoints],
        )
