"""Reusable live Supabase verification script (reads credentials from local ignored .env files).

Never prints passwords, access tokens, or secrets.
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

import httpx
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BACKEND_DIR / ".env")
load_dotenv(BACKEND_DIR / ".env.test.local")


def _require_env(name: str) -> str:
    val = os.getenv(name, "").strip()
    if not val:
        raise RuntimeError(f"Missing required environment variable: {name}")
    return val


def _sign_in(client: httpx.Client, url: str, key: str, email: str, password: str) -> dict:
    r = client.post(
        f"{url}/auth/v1/token?grant_type=password",
        headers={"apikey": key, "Content-Type": "application/json"},
        json={"email": email, "password": password},
    )
    if r.status_code != 200:
        raise RuntimeError(f"Sign-in failed with status {r.status_code}")
    data = r.json()
    return {
        "access_token": data["access_token"],
        "refresh_token": data["refresh_token"],
        "user_id": data["user"]["id"],
    }


def main() -> None:
    supabase_url = _require_env("SUPABASE_URL").rstrip("/")
    anon_key = _require_env("SUPABASE_PUBLISHABLE_KEY")
    user_a_email = _require_env("RAAHI_TEST_USER_A_EMAIL")
    user_a_pass = _require_env("RAAHI_TEST_USER_A_PASSWORD")
    user_b_email = _require_env("RAAHI_TEST_USER_B_EMAIL")
    user_b_pass = _require_env("RAAHI_TEST_USER_B_PASSWORD")

    headers_anon = {
        "apikey": anon_key,
        "Authorization": f"Bearer {anon_key}",
        "Content-Type": "application/json",
    }

    report: dict = {"public_read": {}, "anon_private_blocked": {}, "live_rls": {}}

    with httpx.Client(timeout=15.0) as client:
        for table in ("campuses", "locations", "graph_nodes", "graph_edges", "blocked_paths"):
            r = client.get(f"{supabase_url}/rest/v1/{table}?select=id", headers=headers_anon)
            report["public_read"][table] = {
                "status": r.status_code,
                "count": len(r.json()) if r.status_code == 200 else None,
            }

        for table in ("profiles", "favourite_locations", "saved_routes", "route_history", "user_preferences"):
            r = client.get(f"{supabase_url}/rest/v1/{table}?select=*", headers=headers_anon)
            report["anon_private_blocked"][table] = {"status": r.status_code}

        sess_a = _sign_in(client, supabase_url, anon_key, user_a_email, user_a_pass)
        sess_b = _sign_in(client, supabase_url, anon_key, user_b_email, user_b_pass)

        sys.path.insert(0, str(BACKEND_DIR))
        from app import create_app

        tc = create_app("testing").test_client()
        tok_a = sess_a["access_token"]
        tok_b = sess_b["access_token"]

        r_esc = client.patch(
            f"{supabase_url}/rest/v1/profiles?id=eq.{sess_a['user_id']}",
            headers={"apikey": anon_key, "Authorization": f"Bearer {tok_a}", "Content-Type": "application/json"},
            json={"role": "admin"},
        )
        r_campus = client.post(
            f"{supabase_url}/rest/v1/locations",
            headers={"apikey": anon_key, "Authorization": f"Bearer {tok_a}", "Content-Type": "application/json"},
            json={"id": "unauth_bldg", "campus_id": "demo_campus", "name": "Unauth", "category": "academic", "coord_x": 1, "coord_y": 1},
        )
        inv = tc.get("/api/profile", headers={"Authorization": "Bearer invalid.jwt"})
        guest = tc.get("/api/favourites")
        p_a = tc.get("/api/profile", headers={"Authorization": f"Bearer {tok_a}"})
        p_b = tc.get("/api/profile", headers={"Authorization": f"Bearer {tok_b}"})

        report["live_rls"] = {
            "distinct_users": sess_a["user_id"] != sess_b["user_id"],
            "profile_a": p_a.status_code,
            "profile_b": p_b.status_code,
            "role_escalation_status": r_esc.status_code,
            "non_admin_campus_write_status": r_campus.status_code,
            "invalid_token_status": inv.status_code,
            "guest_private_status": guest.status_code,
        }

    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
