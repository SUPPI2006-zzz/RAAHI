"""Unit tests for Yen's K-shortest loopless alternative routes."""

from algorithms.alternative_routes import find_k_shortest_routes
from algorithms.graph import WeightedGraph
from models.edge import Edge
from models.location import Location


def test_k_shortest_returns_distinct_ranked_loopless_routes():
    g = WeightedGraph()
    for nid in ("A", "B", "C", "D", "E"):
        g.add_node(Location(id=nid, name=nid, category="building", coordinates=(0.0, 0.0)))

    # Route 1: A -> B -> E (20m)
    # Route 2: A -> C -> B -> E (10 + 2 + 10 = 22m, since bc is bidirectional)
    # Route 3: A -> C -> E (25m)
    g.add_edge(Edge(id="ab", source="A", destination="B", distance=10.0))
    g.add_edge(Edge(id="be", source="B", destination="E", distance=10.0))
    g.add_edge(Edge(id="ac", source="A", destination="C", distance=10.0))
    g.add_edge(Edge(id="ce", source="C", destination="E", distance=15.0))
    g.add_edge(Edge(id="ad", source="A", destination="D", distance=15.0))
    g.add_edge(Edge(id="de", source="D", destination="E", distance=15.0))
    g.add_edge(Edge(id="bc", source="B", destination="C", distance=2.0))

    routes = find_k_shortest_routes(g, "A", "E", k=3)
    assert len(routes) == 3

    distances = [r.distance_meters for r in routes]
    assert distances == sorted(distances)
    assert distances == [20.0, 22.0, 25.0]

    # Ensure no duplicates and no cycles
    sigs = {tuple(r.path) for r in routes}
    assert len(sigs) == 3
    for r in routes:
        assert len(set(r.path)) == len(r.path)

    # Original graph must not be mutated (no edges blocked)
    assert all(not e.blocked for e in g.get_all_edges())


def test_k_shortest_fewer_routes_and_blocking():
    g = WeightedGraph()
    for nid in ("A", "B", "C"):
        g.add_node(Location(id=nid, name=nid, category="building", coordinates=(0.0, 0.0)))
    g.add_edge(Edge(id="ab", source="A", destination="B", distance=10.0))
    g.add_edge(Edge(id="bc", source="B", destination="C", distance=10.0))

    routes = find_k_shortest_routes(g, "A", "C", k=3)
    assert len(routes) == 1

    blocked = find_k_shortest_routes(g, "A", "C", k=3, blocked_edges={"ab"})
    assert blocked == []
