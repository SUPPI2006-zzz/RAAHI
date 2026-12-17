"""Unit tests for custom Queue, Stack, and PriorityQueue data structures."""

import math
import pytest

from algorithms.priority_queue import PriorityQueue
from algorithms.queue_ds import Queue
from algorithms.stack_ds import Stack


def test_queue_fifo_operations():
    q = Queue()
    assert q.is_empty() is True
    assert q.size() == 0

    q.enqueue("A")
    q.enqueue("B")
    q.enqueue("C")
    assert q.size() == 3
    assert q.peek() == "A"
    assert q.dequeue() == "A"
    assert q.dequeue() == "B"
    assert q.size() == 1
    assert q.dequeue() == "C"
    assert q.is_empty() is True

    with pytest.raises(IndexError):
        q.dequeue()
    with pytest.raises(IndexError):
        q.peek()


def test_stack_lifo_operations():
    s = Stack()
    assert s.is_empty() is True
    assert s.size() == 0

    s.push(1)
    s.push(2)
    s.push(3)
    assert s.size() == 3
    assert s.peek() == 3
    assert s.pop() == 3
    assert s.pop() == 2
    assert s.pop() == 1
    assert s.is_empty() is True

    with pytest.raises(IndexError):
        s.pop()
    with pytest.raises(IndexError):
        s.peek()


def test_priority_queue_ordering_and_deterministic_ties():
    pq = PriorityQueue()
    assert pq.is_empty() is True

    pq.insert("node_c", 30.0)
    pq.insert("node_a1", 10.0)
    pq.insert("node_a2", 10.0)
    pq.insert("node_b", 20.0)

    assert pq.size() == 4
    assert pq.peek_min() == ("node_a1", 10.0)
    assert pq.extract_min() == ("node_a1", 10.0)
    # Deterministic FIFO tie-breaking for equal priorities
    assert pq.extract_min() == ("node_a2", 10.0)
    assert pq.extract_min() == ("node_b", 20.0)
    assert pq.extract_min() == ("node_c", 30.0)
    assert pq.is_empty() is True

    with pytest.raises(IndexError):
        pq.extract_min()
    with pytest.raises(ValueError):
        pq.insert("bad", math.nan)
    with pytest.raises(ValueError):
        pq.insert("bad_bool", True)
