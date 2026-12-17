"""Unit tests for Dijkstra's shortest path algorithm and route geometry."""

import json
import math
import pytest

from algorithms.dijkstra import dijkstra_shortest_path
from algorithms.graph import WeightedGraph
from models.edge import Edge
from models.location import Location
from tests.test_bfs import build_mandatory_graph


def test_dijkstra_mandatory_graph_and_blocked_reroute():
    g = build_mandatory_graph()

    res = dijkstra_shortest_path(g, "main_gate", "cse", trace=True)
    assert res.success is True
    assert res.algorithm == "Dijkstra"
    assert res.path == ["main_gate", "canteen", "parking", "cse"]
    assert res.distance_meters == 130.0
    assert res.segment_count == 3
    assert res.intermediate_locations == 2
    assert res.is_time_estimate is True
    assert len(res.execution_trace) > 0

    # Block Canteen -> Parking and verify automatic recalculation
    rerouted = dijkstra_shortest_path(
        g, "main_gate", "cse", blocked_edges={"e_can_pkg"}
    )
    assert rerouted.success is True
    assert rerouted.path == ["main_gate", "library", "cse"]
    assert rerouted.distance_meters == 180.0
    assert rerouted.segment_count == 2


def test_dijkstra_accessibility_strictness_and_zero_weights():
    g = WeightedGraph()
    for nid in ("A", "B", "C"):
        g.add_node(Location(id=nid, name=nid, category="building", coordinates=(0.0, 0.0)))

    # Unknown accessibility (None) must NOT be assumed accessible
    g.add_edge(Edge(id="e_unknown", source="A", destination="C", distance=5.0, accessible=None))
    # Stairs must be excluded
    g.add_edge(Edge(id="e_stairs", source="A", destination="B", distance=0.0, pathway_type="stairs", accessible=False))
    # Accessible ramp + walkway
    g.add_edge(Edge(id="e_ramp", source="A", destination="B", distance=0.0, pathway_type="ramp", accessible=True))
    g.add_edge(Edge(id="e_walk", source="B", destination="C", distance=20.0, pathway_type="walkway", accessible=True))

    res = dijkstra_shortest_path(g, "A", "C", accessible_only=True)
    assert res.success is True
    assert res.path == ["A", "B", "C"]
    assert res.edge_ids == ["e_ramp", "e_walk"]
    assert res.distance_meters == 20.0


def test_dijkstra_geometry_reversal_and_json_safety():
    g = WeightedGraph()
    g.add_node(Location(id="A", name="A", category="building", coordinates=(0.0, 0.0)))
    g.add_node(Location(id="B", name="B", category="building", coordinates=(10.0, 10.0)))
    g.add_edge(
        Edge(
            id="e_ab",
            source="A",
            destination="B",
            distance=15.0,
            bidirectional=True,
            waypoints=[(0.0, 0.0), (5.0, 2.0), (10.0, 10.0)],
        )
    )

    rev = dijkstra_shortest_path(g, "B", "A")
    assert rev.success is True
    assert rev.route_coordinates == [[10.0, 10.0], [5.0, 2.0], [0.0, 0.0]]

    # Must serialize to strict JSON without NaN/Infinity
    serialized = json.dumps(rev.to_dict(), allow_nan=False)
    assert "raahi" not in serialized or len(serialized) > 0


def test_dijkstra_invalid_walking_speed_and_empty_graph():
    empty_g = WeightedGraph()
    res = dijkstra_shortest_path(empty_g, "A", "B")
    assert res.success is False

    for bad_speed in (0.0, -1.4, math.nan, math.inf, True):
        with pytest.raises(ValueError):
            dijkstra_shortest_path(empty_g, "A", "B", walking_speed_mps=bad_speed)
