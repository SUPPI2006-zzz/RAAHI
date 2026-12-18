"""Phase 11 final algorithm & edge-case verification tests."""

from __future__ import annotations

from app import create_app


def test_phase11_mandatory_algorithm_distances_and_edge_cases():
    app = create_app("testing")
    client = app.test_client()

    # 1. Dijkstra: 334 m
    dijk = client.post(
        "/api/routes/shortest",
        json={"source": "main_gate", "destination": "cse_dept", "trace": True},
    )
    assert dijk.status_code == 200
    assert dijk.get_json()["data"]["distance_meters"] == 334.0

    # 2. BFS: 370 m, DFS: 911 m
    bfs = client.post(
        "/api/algorithms/bfs",
        json={"source": "main_gate", "destination": "cse_dept"},
    )
    dfs = client.post(
        "/api/algorithms/dfs",
        json={"source": "main_gate", "destination": "cse_dept"},
    )
    assert bfs.status_code == 200
    assert dfs.status_code == 200
    assert bfs.get_json()["data"]["distance_meters"] == 370.0
    assert dfs.get_json()["data"]["distance_meters"] == 911.0

    # 3. Alternatives: 334 m, 360 m, 370 m
    alt = client.post(
        "/api/routes/alternatives",
        json={"source": "main_gate", "destination": "cse_dept", "k": 3},
    )
    assert alt.status_code == 200
    dists = [r["distance_meters"] for r in alt.get_json()["data"]["routes"]]
    assert dists == [334.0, 360.0, 370.0]

    # 4. Accessible route: 168 m
    acc = client.post(
        "/api/routes/accessible",
        json={"source": "central_library", "destination": "cse_dept"},
    )
    assert acc.status_code == 200
    assert acc.get_json()["data"]["distance_meters"] == 168.0

    # 5. Blocked-path recalculation (e02 -> 420 m)
    rec = client.post(
        "/api/routes/recalculate",
        json={
            "source": "main_gate",
            "destination": "cse_dept",
            "blocked_edges": ["e02"],
        },
    )
    assert rec.status_code == 200
    assert rec.get_json()["data"]["distance_meters"] == 420.0

    # 6. Multiple blocked pathways isolating main_gate from cse_dept
    multi_block = client.post(
        "/api/routes/recalculate",
        json={
            "source": "main_gate",
            "destination": "cse_dept",
            "blocked_edges": ["e02", "e03", "e08"],
        },
    )
    assert multi_block.status_code == 200
    assert multi_block.get_json()["success"] is False
    assert multi_block.get_json()["meta"]["reachable"] is False

    # 7. Unreachable accessible route when accessible bypasses are blocked
    acc_block = client.post(
        "/api/routes/recalculate",
        json={
            "source": "basketball_court",
            "destination": "sports_ground",
            "blocked_edges": ["e40", "e41"],
            "accessible_only": True,
        },
    )
    assert acc_block.status_code == 200
    assert acc_block.get_json()["success"] is False
    assert acc_block.get_json()["error"]["code"] == "NO_ROUTE_FOUND"

    # 8. Identical source and destination returns 0m trivial path
    same = client.post(
        "/api/routes/shortest",
        json={"source": "main_gate", "destination": "main_gate"},
    )
    assert same.status_code == 200
    assert same.get_json()["data"]["distance_meters"] == 0.0

    # 9. Invalid location ID
    missing = client.post(
        "/api/routes/shortest",
        json={"source": "nonexistent_building", "destination": "cse_dept"},
    )
    assert missing.status_code == 404
