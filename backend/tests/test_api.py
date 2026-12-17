"""Comprehensive automated tests for the RAAHI Flask REST API."""

from __future__ import annotations

import json
import pytest

from algorithms.graph import WeightedGraph
from app import create_app
from models.edge import Edge
from models.location import Location
from services.navigation_service import NavigationService


@pytest.fixture
def client():
    app = create_app("testing")
    return app.test_client()


def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.get_json()
    assert body["success"] is True
    assert body["service"] == "raahi-backend"
    assert body["status"] == "ok"
    assert body["data"]["navigation_engine_available"] is True
    assert body["data"]["graph_loaded"] is True
    assert body["data"]["dataset_type"] == "demonstration"
    assert body["data"]["node_count"] == 28
    assert body["data"]["edge_count"] == 47


def test_locations_list_filter_categories_and_lookup(client):
    res = client.get("/api/locations")
    assert res.status_code == 200
    body = res.get_json()
    assert body["success"] is True
    # Intersections excluded by default (28 - 4 = 24)
    assert body["data"]["count"] == 24

    res_all = client.get("/api/locations?include_intersections=true")
    assert res_all.get_json()["data"]["count"] == 28

    res_cat = client.get("/api/locations?category=academic&accessible=true&available=true")
    assert res_cat.status_code == 200
    assert res_cat.get_json()["data"]["count"] >= 5

    cats = client.get("/api/locations/categories")
    assert cats.status_code == 200
    assert any(c["category"] == "academic" for c in cats.get_json()["data"]["categories"])

    single = client.get("/api/locations/cse_dept")
    assert single.status_code == 200
    assert single.get_json()["data"]["location"]["name"] == "CSE Department"

    missing = client.get("/api/locations/does_not_exist")
    assert missing.status_code == 404
    assert missing.get_json()["error"]["code"] == "LOCATION_NOT_FOUND"


def test_intelligent_search_endpoint(client):
    for q, expected_id in [
        ("library", "central_library"),
        ("CSE", "cse_dept"),
        ("Computer Science", "cse_dept"),
        ("Canteen", "cafeteria"),
        ("  admin  ", "admin_block"),
        ("Parking", "parking_area"),
    ]:
        res = client.get(f"/api/search?q={q}")
        assert res.status_code == 200
        results = res.get_json()["data"]["results"]
        assert any(r["id"] == expected_id for r in results)

    empty = client.get("/api/search?q=")
    assert empty.status_code == 200
    assert empty.get_json()["data"]["count"] == 0

    bad_limit = client.get("/api/search?q=lib&limit=999")
    assert bad_limit.status_code == 422


def test_graph_endpoint(client):
    res = client.get("/api/graph")
    assert res.status_code == 200
    data = res.get_json()["data"]
    assert data["dataset_type"] == "demonstration"
    assert data["coordinate_system"] == "local_meters_2d"
    assert data["node_count"] == 28
    assert data["edge_count"] == 47
    assert len(data["nodes"]) == 28
    assert len(data["edges"]) == 47


def test_shortest_route_matches_phase3_334m(client):
    res = client.post(
        "/api/routes/shortest",
        json={
            "source": "main_gate",
            "destination": "cse_dept",
            "accessible_only": False,
            "walking_speed": 1.4,
            "trace": True,
        },
    )
    assert res.status_code == 200
    data = res.get_json()["data"]
    assert data["algorithm"] == "Dijkstra"
    assert data["distance_meters"] == 334.0
    assert data["path"] == ["main_gate", "jct_plaza", "garden", "central_library", "cse_dept"]
    assert len(data["instructions"]) >= 5
    assert len(data["execution_trace"]) > 0
    # Ensure strict JSON serialization
    json.dumps(data, allow_nan=False)


def test_alternative_routes_match_phase3(client):
    res = client.post(
        "/api/routes/alternatives",
        json={
            "source": "main_gate",
            "destination": "cse_dept",
            "k": 3,
            "accessible_only": False,
        },
    )
    assert res.status_code == 200
    routes = res.get_json()["data"]["routes"]
    assert len(routes) == 3
    assert [r["distance_meters"] for r in routes] == [334.0, 360.0, 370.0]
    assert routes[0]["additional_distance_meters"] == 0.0
    assert routes[1]["additional_distance_meters"] == 26.0


def test_accessible_route_matches_phase3_168m(client):
    std = client.post(
        "/api/routes/shortest",
        json={"source": "central_library", "destination": "cse_dept"},
    )
    acc = client.post(
        "/api/routes/accessible",
        json={"source": "central_library", "destination": "cse_dept"},
    )
    assert std.get_json()["data"]["distance_meters"] == 90.0
    acc_data = acc.get_json()["data"]
    assert acc_data["distance_meters"] == 168.0
    assert "e24" not in acc_data["edge_ids"]


def test_recalculate_route_and_request_isolation(client):
    recalc = client.post(
        "/api/routes/recalculate",
        json={
            "source": "main_gate",
            "destination": "cse_dept",
            "blocked_edges": ["e02"],
            "accessible_only": False,
        },
    )
    assert recalc.status_code == 200
    recalc_data = recalc.get_json()["data"]
    assert recalc_data["distance_meters"] == 420.0
    assert recalc_data["excluded_edges"] == ["e02"]

    # Subsequent request must NOT be affected by previous request's blocked_edges
    normal = client.post(
        "/api/routes/shortest",
        json={"source": "main_gate", "destination": "cse_dept"},
    )
    assert normal.get_json()["data"]["distance_meters"] == 334.0


def test_algorithm_endpoints_and_comparison(client):
    bfs_res = client.post(
        "/api/algorithms/bfs",
        json={"source": "main_gate", "destination": "cse_dept", "trace": True},
    )
    assert bfs_res.status_code == 200
    assert bfs_res.get_json()["data"]["algorithm"] == "BFS"
    assert bfs_res.get_json()["data"]["guarantees_shortest_distance"] is False

    dfs_res = client.post(
        "/api/algorithms/dfs",
        json={"source": "main_gate", "destination": "cse_dept", "trace": True},
    )
    assert dfs_res.status_code == 200
    assert dfs_res.get_json()["data"]["algorithm"] == "DFS"
    assert dfs_res.get_json()["data"]["guarantees_shortest_distance"] is False

    dijk_res = client.post(
        "/api/algorithms/dijkstra",
        json={"source": "main_gate", "destination": "cse_dept", "trace": True},
    )
    assert dijk_res.status_code == 200
    assert dijk_res.get_json()["data"]["guarantees_shortest_distance"] is True

    comp = client.post(
        "/api/algorithms/compare",
        json={"source": "main_gate", "destination": "cse_dept"},
    )
    assert comp.status_code == 200
    comp_data = comp.get_json()["data"]
    assert comp_data["results"]["dijkstra"]["distance_meters"] == 334.0
    assert comp_data["results"]["bfs"]["distance_meters"] == 370.0


def test_validation_error_handling_and_same_node(client):
    # Invalid JSON
    bad_json = client.post(
        "/api/routes/shortest",
        data="{not-json",
        content_type="application/json",
    )
    assert bad_json.status_code == 400
    assert bad_json.get_json()["error"]["code"] == "INVALID_JSON"

    # Wrong Content-Type
    wrong_ct = client.post("/api/routes/shortest", data="hello")
    assert wrong_ct.status_code == 415

    # Missing parameter
    missing = client.post("/api/routes/shortest", json={"source": "main_gate"})
    assert missing.status_code == 422

    # Unknown location
    unknown = client.post(
        "/api/routes/shortest",
        json={"source": "main_gate", "destination": "ghost_building"},
    )
    assert unknown.status_code == 404

    # Invalid walking speed
    bad_speed = client.post(
        "/api/routes/shortest",
        json={"source": "main_gate", "destination": "cse_dept", "walking_speed": -2},
    )
    assert bad_speed.status_code == 422

    # Invalid blocked edges
    bad_edge = client.post(
        "/api/routes/recalculate",
        json={
            "source": "main_gate",
            "destination": "cse_dept",
            "blocked_edges": ["nonexistent_edge"],
        },
    )
    assert bad_edge.status_code == 422

    # Invalid HTTP method
    bad_method = client.get("/api/routes/shortest")
    assert bad_method.status_code == 405

    # Same source and destination
    same = client.post(
        "/api/routes/shortest",
        json={"source": "main_gate", "destination": "main_gate"},
    )
    assert same.status_code == 200
    assert same.get_json()["data"]["distance_meters"] == 0.0


def test_unreachable_destination_consistent_response():
    g = WeightedGraph()
    g.add_node(Location(id="a", name="A", category="building", coordinates=(0.0, 0.0)))
    g.add_node(Location(id="b", name="B", category="building", coordinates=(10.0, 0.0)))
    svc = NavigationService(g)
    app = create_app("testing", navigation_service=svc)
    tc = app.test_client()

    res = tc.post("/api/routes/shortest", json={"source": "a", "destination": "b"})
    assert res.status_code == 200
    body = res.get_json()
    assert body["success"] is False
    assert body["error"]["code"] == "NO_ROUTE_FOUND"
    assert body["meta"]["reachable"] is False


def test_cors_and_rate_limiting():
    app = create_app(
        "testing",
        config_overrides={
            "RATELIMIT_ENABLED": True,
            "RATE_LIMIT_SEARCH": "2 per minute",
        },
    )
    tc = app.test_client()

    cors_res = tc.get("/api/health", headers={"Origin": "http://localhost:5173"})
    assert cors_res.headers.get("Access-Control-Allow-Origin") == "http://localhost:5173"

    assert tc.get("/api/search?q=lib").status_code == 200
    assert tc.get("/api/search?q=cse").status_code == 200
    limited = tc.get("/api/search?q=ece")
    assert limited.status_code == 429
    assert limited.get_json()["error"]["code"] == "RATE_LIMIT_EXCEEDED"
