"""Location node model for campus graphs."""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any


@dataclass
class Location:
    """Represents a campus building, landmark, or pathway intersection."""

    id: str
    name: str
    category: str
    coordinates: tuple[float, float]
    description: str = ""
    building_id: str | None = None
    accessible: bool = True
    active: bool = True
    node_type: str = "building"

    def __post_init__(self) -> None:
        if not isinstance(self.id, str) or not self.id.strip():
            raise ValueError("Location id must be a non-empty string.")
        if not isinstance(self.name, str) or not self.name.strip():
            raise ValueError("Location name must be a non-empty string.")
        if not isinstance(self.category, str) or not self.category.strip():
            raise ValueError("Location category must be a non-empty string.")
        if (
            not isinstance(self.coordinates, (tuple, list))
            or len(self.coordinates) != 2
        ):
            raise ValueError("Location coordinates must be a 2-element (x, y) pair.")
        x, y = self.coordinates
        if isinstance(x, bool) or isinstance(y, bool):
            raise ValueError("Location coordinates must be numeric, not boolean.")
        try:
            fx = float(x)
            fy = float(y)
        except (TypeError, ValueError) as exc:
            raise ValueError("Location coordinates must be numeric.") from exc
        if not (math.isfinite(fx) and math.isfinite(fy)):
            raise ValueError("Location coordinates must be finite numbers.")
        self.coordinates = (fx, fy)

    def to_dict(self) -> dict[str, Any]:
        """Serialize location to a JSON-safe dictionary."""
        return {
            "id": self.id,
            "name": self.name,
            "category": self.category,
            "description": self.description,
            "coordinates": [self.coordinates[0], self.coordinates[1]],
            "building_id": self.building_id,
            "accessible": self.accessible,
            "active": self.active,
            "node_type": self.node_type,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> Location:
        """Create a Location instance from a dictionary."""
        coords = data["coordinates"]
        return cls(
            id=data["id"],
            name=data["name"],
            category=data.get("category", "general"),
            coordinates=(coords[0], coords[1]),
            description=data.get("description", ""),
            building_id=data.get("building_id"),
            accessible=bool(data.get("accessible", True)),
            active=bool(data.get("active", True)),
            node_type=data.get("node_type", "building"),
        )
