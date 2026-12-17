"""Execution trace recorder for step-by-step algorithm visualization."""

from __future__ import annotations

import math
from typing import Any


def _json_safe_distance(value: float | None) -> float | None:
    """Convert infinite or NaN distances to None so traces stay JSON-safe."""
    if value is None:
        return None
    if math.isnan(value) or math.isinf(value):
        return None
    return round(float(value), 3)


class ExecutionTracer:
    """Records structured, bounded algorithm execution events."""

    def __init__(self, enabled: bool = False, max_events: int = 2000) -> None:
        if max_events < 0:
            raise ValueError("max_events cannot be negative.")
        self.enabled = enabled
        self.max_events = max_events
        self.events: list[dict[str, Any]] = []
        self.truncated = False
        self._step = 0

    def record(
        self,
        event_type: str,
        *,
        current_node: str | None = None,
        neighbor_node: str | None = None,
        edge_id: str | None = None,
        previous_distance: float | None = None,
        updated_distance: float | None = None,
        structure_state: dict[str, Any] | None = None,
    ) -> None:
        """Append a single trace event if tracing is enabled and within limits."""
        if not self.enabled:
            return
        if len(self.events) >= self.max_events:
            self.truncated = True
            return

        self._step += 1
        event: dict[str, Any] = {
            "step": self._step,
            "event_type": event_type,
            "current_node": current_node,
            "neighbor_node": neighbor_node,
            "edge_id": edge_id,
            "previous_distance": _json_safe_distance(previous_distance),
            "updated_distance": _json_safe_distance(updated_distance),
        }
        if structure_state is not None:
            event["structure_state"] = structure_state
        self.events.append(event)
