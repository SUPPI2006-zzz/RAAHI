"""Mocked unit & integration tests for JWT auth, personal endpoints, and RLS isolation.

Note: These tests use locally signed JWTs and an in-memory httpx.MockTransport
simulating Supabase PostgREST + Row Level Security (auth.uid() = user_id).
Live Supabase integration tests require real project credentials in .env.
"""

from __future__ import annotations

import json
import time
import uuid
from urllib.parse import parse_qs, urlparse

import httpx
import jwt
import pytest

from app import create_app
from services.supabase_service import SupabaseService

TEST_SUPABASE_URL = "https://mock-project.supabase.co"
TEST_JWT_SECRET = "test-only-hs256-secret-key-at-least-32-bytes"
USER_A = "11111111-1111-1111-1111-111111111111"
USER_B = "22222222-2222-2222-2222-222222222222"


def _make_token(
    sub: str = USER_A,
    *,
    exp_offset: int = 3600,
    aud: str = "authenticated",
    iss: str = f"{TEST_SUPABASE_URL}/auth/v1",
    secret: str = TEST_JWT_SECRET,
) -> str:
    now = int(time.time())
    payload = {
        "sub": sub,
        "email": f"{sub[:4]}@example.edu",
        "aud": aud,
        "iss": iss,
        "iat": now,
        "exp": now + exp_offset,
    }
    return jwt.encode(payload, secret, algorithm="HS256")


class _MockRlsStore:
    """In-memory PostgREST + RLS simulator keyed by user_id from Bearer JWT."""

    def __init__(self) -> None:
        self.tables: dict[str, list[dict]] = {
            "profiles": [
                {"id": USER_A, "email": "1111@example.edu", "full_name": "User A", "role": "student"},
                {"id": USER_B, "email": "2222@example.edu", "full_name": "User B", "role": "student"},
            ],
            "favourite_locations": [],
            "saved_routes": [],
            "route_history": [],
            "user_preferences": [
                {
                    "user_id": USER_A,
                    "theme": "dark",
                    "reduced_motion": False,
                    "walking_speed_mps": 1.4,
                    "accessible_only": False,
                    "default_start_location_id": None,
                    "preferred_route_type": "shortest",
                }
            ],
        }

    def handler(self, request: httpx.Request) -> httpx.Response:
        auth = request.headers.get("Authorization", "")
        token = auth.replace("Bearer ", "", 1)
        claims = jwt.decode(
            token,
            TEST_JWT_SECRET,
            algorithms=["HS256"],
            audience="authenticated",
            issuer=f"{TEST_SUPABASE_URL}/auth/v1",
        )
        uid = claims["sub"]

        parsed = urlparse(str(request.url))
        table = parsed.path.rsplit("/", 1)[-1]
        qs = parse_qs(parsed.query)
        rows = self.tables.setdefault(table, [])
        owner_key = "id" if table == "profiles" else "user_id"

        def matches(row: dict) -> bool:
            if row.get(owner_key) != uid:
                return False
            for key, vals in qs.items():
                if key in {"select", "order", "limit", "offset"}:
                    continue
                val = vals[0]
                if val.startswith("eq."):
                    target = val[3:]
                    if str(row.get(key)) != target:
                        return False
            return True

        if request.method == "GET":
            matched = [r for r in rows if matches(r)]
            return httpx.Response(200, json=matched)

        if request.method == "POST":
            body = json.loads(request.content.decode("utf-8"))
            if body.get(owner_key) != uid:
                return httpx.Response(403, json={"message": "RLS violation"})
            if table == "favourite_locations":
                for existing in rows:
                    if existing["user_id"] == uid and existing["location_id"] == body["location_id"]:
                        return httpx.Response(409, json={"message": "Duplicate"})
            record = {"id": str(uuid.uuid4()), **body}
            rows.append(record)
            return httpx.Response(201, json=[record])

        if request.method == "PATCH":
            body = json.loads(request.content.decode("utf-8"))
            updated = []
            for r in rows:
                if matches(r):
                    r.update(body)
                    updated.append(r)
            return httpx.Response(200, json=updated)

        if request.method == "DELETE":
            kept = []
            deleted = []
            for r in rows:
                if matches(r):
                    deleted.append(r)
                else:
                    kept.append(r)
            self.tables[table] = kept
            return httpx.Response(200, json=deleted)

        return httpx.Response(405)


@pytest.fixture
def auth_client():
    store = _MockRlsStore()
    supa = SupabaseService(
        TEST_SUPABASE_URL,
        "sb_publishable_test_key",
        transport=httpx.MockTransport(store.handler),
    )
    app = create_app(
        "testing",
        config_overrides={
            "SUPABASE_URL": TEST_SUPABASE_URL,
            "SUPABASE_PUBLISHABLE_KEY": "sb_publishable_test_key",
            "SUPABASE_JWT_SECRET": TEST_JWT_SECRET,
        },
        supabase_service=supa,
    )
    return app.test_client()


def test_missing_invalid_and_expired_tokens(auth_client):
    assert auth_client.get("/api/profile").status_code == 401
    assert auth_client.get("/api/profile", headers={"Authorization": "Bearer "}).status_code == 401

    bad_sig = _make_token(secret="wrong-secret-key-at-least-32-bytes!!")
    assert auth_client.get(
        "/api/profile", headers={"Authorization": f"Bearer {bad_sig}"}
    ).status_code == 401

    expired = _make_token(exp_offset=-60)
    assert auth_client.get(
        "/api/profile", headers={"Authorization": f"Bearer {expired}"}
    ).status_code == 401

    wrong_aud = _make_token(aud="wrong-audience")
    assert auth_client.get(
        "/api/profile", headers={"Authorization": f"Bearer {wrong_aud}"}
    ).status_code == 401


def test_profile_and_preferences_crud(auth_client):
    headers = {"Authorization": f"Bearer {_make_token(USER_A)}"}

    prof = auth_client.get("/api/profile", headers=headers)
    assert prof.status_code == 200
    assert prof.get_json()["data"]["profile"]["full_name"] == "User A"

    # Attempted role escalation in PATCH must be ignored (role stays 'student')
    upd = auth_client.patch(
        "/api/profile",
        headers=headers,
        json={"full_name": "Updated A", "role": "admin"},
    )
    assert upd.status_code == 200
    assert upd.get_json()["data"]["profile"]["full_name"] == "Updated A"
    assert upd.get_json()["data"]["profile"]["role"] == "student"

    prefs = auth_client.get("/api/preferences", headers=headers)
    assert prefs.status_code == 200
    assert prefs.get_json()["data"]["preferences"]["walking_speed_mps"] == 1.4

    upd_prefs = auth_client.patch(
        "/api/preferences",
        headers=headers,
        json={
            "theme": "light",
            "reduced_motion": True,
            "walking_speed_mps": 1.6,
            "accessible_only": True,
            "default_start_location_id": "main_gate",
            "preferred_route_type": "accessible",
        },
    )
    assert upd_prefs.status_code == 200
    p = upd_prefs.get_json()["data"]["preferences"]
    assert p["theme"] == "light"
    assert p["reduced_motion"] is True
    assert p["default_start_location_id"] == "main_gate"

    bad_prefs = auth_client.patch(
        "/api/preferences", headers=headers, json={"theme": "neon"}
    )
    assert bad_prefs.status_code == 422


def test_favourites_saved_routes_history_and_cross_user_isolation(auth_client):
    headers_a = {"Authorization": f"Bearer {_make_token(USER_A)}"}
    headers_b = {"Authorization": f"Bearer {_make_token(USER_B)}"}

    # User A adds a favourite
    fav = auth_client.post(
        "/api/favourites",
        headers=headers_a,
        json={"location_id": "central_library", "label": "Study Spot"},
    )
    assert fav.status_code == 201
    fav_id = fav.get_json()["data"]["favourite"]["id"]

    # Duplicate prevention for User A
    dup = auth_client.post(
        "/api/favourites",
        headers=headers_a,
        json={"location_id": "central_library"},
    )
    assert dup.status_code == 409

    # User B cannot see or delete User A's favourite
    list_b = auth_client.get("/api/favourites", headers=headers_b)
    assert list_b.get_json()["data"]["count"] == 0
    del_b = auth_client.delete(f"/api/favourites/{fav_id}", headers=headers_b)
    assert del_b.status_code == 404

    # User A saves a route and logs history
    sr = auth_client.post(
        "/api/saved-routes",
        headers=headers_a,
        json={
            "name": "Morning Walk",
            "source_location_id": "main_gate",
            "destination_location_id": "cse_dept",
            "distance_meters": 334.0,
            "estimated_time_seconds": 238.57,
            "path_node_ids": ["main_gate", "jct_plaza", "garden", "central_library", "cse_dept"],
        },
    )
    assert sr.status_code == 201
    sr_id = sr.get_json()["data"]["saved_route"]["id"]

    hist = auth_client.post(
        "/api/history",
        headers=headers_a,
        json={
            "source_location_id": "main_gate",
            "destination_location_id": "cse_dept",
            "distance_meters": 334.0,
            "estimated_time_seconds": 238.57,
            "path_node_ids": ["main_gate", "jct_plaza", "garden", "central_library", "cse_dept"],
        },
    )
    assert hist.status_code == 201
    hist_id = hist.get_json()["data"]["history_entry"]["id"]

    # User B still sees zero saved routes and zero history
    assert auth_client.get("/api/saved-routes", headers=headers_b).get_json()["data"]["count"] == 0
    assert auth_client.get("/api/history", headers=headers_b).get_json()["data"]["count"] == 0

    # User A deletes own records
    assert auth_client.delete(f"/api/favourites/{fav_id}", headers=headers_a).status_code == 200
    assert auth_client.delete(f"/api/saved-routes/{sr_id}", headers=headers_a).status_code == 200
    assert auth_client.delete(f"/api/history/{hist_id}", headers=headers_a).status_code == 200


def test_database_connection_failure_returns_503():
    def failing_transport(_request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("Simulated connection refused")

    supa = SupabaseService(
        TEST_SUPABASE_URL,
        "sb_publishable_test_key",
        transport=httpx.MockTransport(failing_transport),
    )
    app = create_app(
        "testing",
        config_overrides={
            "SUPABASE_URL": TEST_SUPABASE_URL,
            "SUPABASE_PUBLISHABLE_KEY": "sb_publishable_test_key",
            "SUPABASE_JWT_SECRET": TEST_JWT_SECRET,
        },
        supabase_service=supa,
    )
    tc = app.test_client()
    headers = {"Authorization": f"Bearer {_make_token(USER_A)}"}

    res = tc.get("/api/favourites", headers=headers)
    assert res.status_code == 503
    assert res.get_json()["error"]["code"] == "DATABASE_UNAVAILABLE"
