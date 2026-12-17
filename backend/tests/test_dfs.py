"""Unit tests for iterative Depth-First Search (DFS)."""

from algorithms.dfs import dfs_explore
from algorithms.graph import WeightedGraph
from models.edge import Edge
from models.location import Location


def test_dfs_handles_cycles_and_connectivity():
    g = WeightedGraph()
    for nid in ("A", "B", "C", "D"):
        g.add_node(Location(id=nid, name=nid, category="building", coordinates=(0.0, 0.0)))
    g.add_edge(Edge(id="e1", source="A", destination="B", distance=10.0))
    g.add_edge(Edge(id="e2", source="B", destination="C", distance=10.0))
    g.add_edge(Edge(id="e3", source="C", destination="A", distance=10.0))
    g.add_edge(Edge(id="e4", source="C", destination="D", distance=15.0))

    explore = dfs_explore(g, "A", trace=True)
    assert explore.success is True
    assert set(explore.visited_nodes) == {"A", "B", "C", "D"}
    assert explore.metadata["guarantees_shortest_path"] is False
    assert len(explore.execution_trace) > 0

    path_res = dfs_explore(g, "A", "D")
    assert path_res.success is True
    assert path_res.path[0] == "A"
    assert path_res.path[-1] == "D"


def test_dfs_unavailable_destination_and_blocked_edges():
    g = WeightedGraph()
    for nid in ("A", "B", "C"):
        g.add_node(Location(id=nid, name=nid, category="building", coordinates=(0.0, 0.0)))
    g.add_edge(Edge(id="e1", source="A", destination="B", distance=10.0))

    unavail = dfs_explore(g, "A", "C")
    assert unavail.success is False
    assert "unreachable" in unavail.error.lower()

    blocked = dfs_explore(g, "A", "B", blocked_edges={"e1"})
    assert blocked.success is False
