"""Integration tests for NavigationService and the demonstration campus dataset."""

from pathlib import Path

from services.navigation_service import NavigationService

DEMO_JSON = Path(__file__).resolve().parent.parent / "data" / "demo_campus.json"


def test_demo_campus_dataset_loads_and_meets_scale():
    svc = NavigationService.from_json_file(DEMO_JSON)
    data = svc.get_graph_data()

    assert data["dataset_type"] == "demonstration"
    assert data["node_count"] >= 24
    assert data["edge_count"] >= 35
    assert svc.graph.validate_integrity() == []


def test_navigation_service_search_routing_blocking_and_comparison():
    svc = NavigationService.from_json_file(DEMO_JSON)

    results = svc.search_locations("Library")
    assert any(loc["id"] == "central_library" for loc in results)

    shortest = svc.find_shortest_route("main_gate", "cse_dept")
    assert shortest.success is True
    assert shortest.distance_meters > 0
    assert len(shortest.route_coordinates) >= 2

    min_hop = svc.find_minimum_hop_route("main_gate", "cse_dept")
    assert min_hop.success is True

    alts = svc.find_alternative_routes("main_gate", "cse_dept", k=3)
    assert len(alts) >= 2
    assert alts[0].distance_meters <= alts[1].distance_meters

    # Accessible route should avoid stairs edge e24 (central_library <-> cse_dept)
    accessible = svc.find_shortest_route(
        "central_library", "cse_dept", accessible_only=True
    )
    assert accessible.success is True
    assert "e24" not in accessible.edge_ids

    # Block an edge on the shortest path and verify recalculation
    first_edge = shortest.edge_ids[0]
    svc.block_pathway(first_edge)
    rerouted = svc.find_shortest_route("main_gate", "cse_dept")
    assert rerouted.success is True
    assert first_edge not in rerouted.edge_ids
    svc.unblock_pathway(first_edge)

    comparison = svc.compare_algorithms("main_gate", "cse_dept")
    assert comparison["results"]["dijkstra"]["success"] is True
    assert comparison["results"]["bfs"]["success"] is True
    assert comparison["results"]["dfs"]["success"] is True
    assert "Dijkstra" in comparison["algorithm_purposes"]
