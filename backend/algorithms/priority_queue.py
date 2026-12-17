"""Min-heap Priority Queue with deterministic FIFO tie-breaking."""

from __future__ import annotations

import heapq
import itertools
import math
from typing import Generic, TypeVar

T = TypeVar("T")


class PriorityQueue(Generic[T]):
    """Min-priority queue backed by Python's binary min-heap (heapq)."""

    def __init__(self) -> None:
        self._heap: list[tuple[float, int, T]] = []
        self._counter = itertools.count()

    def insert(self, item: T, priority: float) -> None:
        """Insert an item with a finite numeric priority."""
        if isinstance(priority, bool):
            raise ValueError("Priority cannot be a boolean.")
        p = float(priority)
        if math.isnan(p):
            raise ValueError("Priority cannot be NaN.")
        heapq.heappush(self._heap, (p, next(self._counter), item))

    def extract_min(self) -> tuple[T, float]:
        """Remove and return (item, priority) for the minimum priority element."""
        if not self._heap:
            raise IndexError("Cannot extract_min from an empty priority queue.")
        priority, _, item = heapq.heappop(self._heap)
        return item, priority

    def peek_min(self) -> tuple[T, float]:
        """Return (item, priority) for the minimum element without removing it."""
        if not self._heap:
            raise IndexError("Cannot peek_min on an empty priority queue.")
        priority, _, item = self._heap[0]
        return item, priority

    def is_empty(self) -> bool:
        """Return True if the priority queue is empty."""
        return len(self._heap) == 0

    def size(self) -> int:
        """Return the number of entries currently in the heap."""
        return len(self._heap)
