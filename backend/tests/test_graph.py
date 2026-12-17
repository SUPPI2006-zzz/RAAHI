"""Unit tests for WeightedGraph, Location, and Edge validation."""

import math
import pytest

from algorithms.graph import WeightedGraph
from models.edge import Edge
from models.location import Location


def _loc(loc_id: str, name: str | None = None, accessible: bool = True) -> Location:
    return Location(
        id=loc_id,
        name=name or loc_id,
        category="academic",
        coordinates=(10.0, 20.0),
        accessible=accessible,
    )


def test_graph_crud_and_cascade_node_removal():
    g = WeightedGraph()
    g.add_node(_loc("A"))
    g.add_node(_loc("B"))
    g.add_node(_loc("C"))
    g.add_edge(Edge(id="e1", source="A", destination="B", distance=50.0))
    g.add_edge(Edge(id="e2", source="B", destination="C", distance=40.0))

    assert g.node_count() == 3
    assert g.edge_count() == 2
    assert g.is_connected("A", "C") is True
    assert g.validate_integrity() == []

    # Removing B must also remove e1 and e2
    g.remove_node("B")
    assert g.node_count() == 2
    assert g.edge_count() == 0
    assert g.is_connected("A", "C") is False
    assert g.validate_integrity() == []


def test_graph_rejects_invalid_weights_and_duplicates():
    g = WeightedGraph()
    g.add_node(_loc("A"))
    g.add_node(_loc("B"))

    with pytest.raises(ValueError):
        g.add_node(_loc("A"))

    for bad_weight in (-1.0, math.nan, math.inf, -math.inf, True, "abc"):
        with pytest.raises(ValueError):
            Edge(id="bad", source="A", destination="B", distance=bad_weight)

    with pytest.raises(KeyError):
        g.add_edge(Edge(id="missing", source="A", destination="Z", distance=10.0))

    g.add_edge(Edge(id="e1", source="A", destination="B", distance=10.0))
    with pytest.raises(ValueError):
        g.add_edge(Edge(id="e1", source="A", destination="B", distance=20.0))


def test_graph_block_unblock_and_update_weight():
    g = WeightedGraph()
    g.add_node(_loc("A"))
    g.add_node(_loc("B"))
    g.add_edge(Edge(id="e1", source="A", destination="B", distance=25.0))

    assert g.is_connected("A", "B") is True
    g.block_pathway("e1")
    assert g.is_connected("A", "B") is False
    g.unblock_pathway("e1")
    assert g.is_connected("A", "B") is True

    g.update_edge_weight("e1", 75.0)
    assert g.get_edge("e1").distance == 75.0
    with pytest.raises(ValueError):
        g.update_edge_weight("e1", -5.0)
