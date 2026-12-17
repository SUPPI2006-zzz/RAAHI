"""FIFO Queue data structure using collections.deque."""

from __future__ import annotations

from collections import deque
from typing import Generic, TypeVar

T = TypeVar("T")


class Queue(Generic[T]):
    """First-In, First-Out (FIFO) queue with O(1) enqueue and dequeue."""

    def __init__(self) -> None:
        self._items: deque[T] = deque()

    def enqueue(self, item: T) -> None:
        """Add an item to the back of the queue."""
        self._items.append(item)

    def dequeue(self) -> T:
        """Remove and return the front item. Raises IndexError if empty."""
        if not self._items:
            raise IndexError("Cannot dequeue from an empty queue.")
        return self._items.popleft()

    def peek(self) -> T:
        """Return the front item without removing it. Raises IndexError if empty."""
        if not self._items:
            raise IndexError("Cannot peek at an empty queue.")
        return self._items[0]

    def is_empty(self) -> bool:
        """Return True if the queue has no items."""
        return len(self._items) == 0

    def size(self) -> int:
        """Return the number of items in the queue."""
        return len(self._items)

    def to_list(self) -> list[T]:
        """Return a shallow snapshot list of items from front to back."""
        return list(self._items)
