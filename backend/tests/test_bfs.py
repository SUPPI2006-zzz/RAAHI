"""Unit tests for Breadth-First Search (BFS) minimum-edge pathfinding."""

from algorithms.bfs import bfs_reachable_locations, bfs_shortest_hops
from algorithms.graph import WeightedGraph
from models.edge import Edge
from models.location import Location


def build_mandatory_graph() -> WeightedGraph:
    """Construct the hand-calculated verification graph from the specification."""
    g = WeightedGraph()
    for node_id, name, coords in [
        ("main_gate", "Main Gate", (0.0, 0.0)),
        ("library", "Library", (100.0, 0.0)),
        ("cse", "CSE", (180.0, 0.0)),
        ("canteen", "Canteen", (0.0, 60.0)),
        ("parking", "Parking", (40.0, 60.0)),
    ]:
        g.add_node(Location(id=node_id, name=name, category="building", coordinates=coords))

    g.add_edge(Edge(id="e_gate_lib", source="main_gate", destination="library", distance=100.0))
    g.add_edge(Edge(id="e_lib_cse", source="library", destination="cse", distance=80.0))
    g.add_edge(Edge(id="e_gate_can", source="main_gate", destination="canteen", distance=60.0))
    g.add_edge(Edge(id="e_can_pkg", source="canteen", destination="parking", distance=40.0))
    g.add_edge(Edge(id="e_pkg_cse", source="parking", destination="cse", distance=30.0))
    return g


def test_bfs_mandatory_minimum_edge_route():
    g = build_mandatory_graph()
    res = bfs_shortest_hops(g, "main_gate", "cse", trace=True)

    assert res.success is True
    assert res.algorithm == "BFS"
    assert res.path == ["main_gate", "library", "cse"]
    assert res.distance_meters == 180.0
    assert res.segment_count == 2
    assert len(res.execution_trace) > 0
    assert res.execution_trace[0]["event_type"] == "algorithm_started"
    assert res.execution_trace[-1]["event_type"] == "algorithm_completed"


def test_bfs_same_node_invalid_and_disconnected():
    g = build_mandatory_graph()
    same = bfs_shortest_hops(g, "main_gate", "main_gate")
    assert same.success is True
    assert same.path == ["main_gate"]
    assert same.distance_meters == 0.0

    invalid = bfs_shortest_hops(g, "unknown", "cse")
    assert invalid.success is False
    assert invalid.error is not None

    g.add_node(Location(id="isolated", name="Isolated", category="building", coordinates=(999.0, 999.0)))
    disconn = bfs_shortest_hops(g, "main_gate", "isolated")
    assert disconn.success is False
    assert "No route" in disconn.error


def test_bfs_one_way_blocked_and_reachability():
    g = WeightedGraph()
    for nid in ("A", "B", "C"):
        g.add_node(Location(id=nid, name=nid, category="building", coordinates=(0.0, 0.0)))
    g.add_edge(Edge(id="e_ab", source="A", destination="B", distance=10.0, bidirectional=False))
    g.add_edge(Edge(id="e_bc", source="B", destination="C", distance=10.0, bidirectional=False))

    assert bfs_shortest_hops(g, "A", "C").success is True
    assert bfs_shortest_hops(g, "C", "A").success is False
    assert bfs_reachable_locations(g, "A") == ["A", "B", "C"]
    assert bfs_reachable_locations(g, "A", blocked_edges={"e_bc"}) == ["A", "B"]
