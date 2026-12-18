"""Phase 10 security, rate limiting, header, validation, and abuse-protection tests."""

from __future__ import annotations

from app import create_app


def test_security_headers_and_private_cache_control():
    app = create_app("testing")
    client = app.test_client()

    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "DENY"
    assert res.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
    assert "geolocation=()" in (res.headers.get("Permissions-Policy") or "")
    assert res.headers.get("X-Request-ID")

    priv = client.get("/api/profile")
    assert priv.status_code == 401
    assert priv.headers.get("Cache-Control") == "no-store"


def test_rate_limit_enforcement_retry_after_and_spoofed_forwarded_for():
    app = create_app(
        "testing",
        config_overrides={
            "RATELIMIT_ENABLED": True,
            "RATELIMIT_STORAGE_URI": "memory://",
            "RATE_LIMIT_ALGORITHM_COMPARE": "2 per minute",
            "TRUSTED_PROXY_COUNT": 0,
        },
    )
    client = app.test_client()
    payload = {"source": "main_gate", "destination": "cse_dept"}

    r1 = client.post("/api/algorithms/compare", json=payload)
    r2 = client.post("/api/algorithms/compare", json=payload)
    assert r1.status_code == 200
    assert r2.status_code == 200

    # Spoofing X-Forwarded-For must NOT bypass IP rate limit when TRUSTED_PROXY_COUNT=0
    r3 = client.post(
        "/api/algorithms/compare",
        json=payload,
        headers={"X-Forwarded-For": "203.0.113.99"},
    )
    assert r3.status_code == 429
    assert r3.headers.get("Retry-After") is not None
    body = r3.get_json()
    assert body["success"] is False
    assert body["error"]["code"] == "RATE_LIMIT_EXCEEDED"


def test_input_validation_oversized_body_and_trace_truncation():
    app = create_app(
        "testing",
        config_overrides={"MAX_CONTENT_LENGTH": 256, "MAX_TRACE_EVENTS": 5},
    )
    client = app.test_client()

    # Oversized JSON payload -> 413
    oversized = client.post(
        "/api/routes/shortest",
        data='{"source": "main_gate", "destination": "' + ("a" * 512) + '"}',
        content_type="application/json",
    )
    assert oversized.status_code == 413
    assert oversized.get_json()["error"]["code"] == "PAYLOAD_TOO_LARGE"

    # Search query > 100 chars -> 422
    long_search = client.get(f"/api/search?q={'x' * 101}")
    assert long_search.status_code == 422
    assert long_search.get_json()["error"]["code"] == "QUERY_TOO_LONG"

    # Field > 120 chars -> 422
    long_field = client.post(
        "/api/routes/shortest",
        json={"source": "a" * 121, "destination": "cse_dept"},
    )
    assert long_field.status_code == 422
    assert long_field.get_json()["error"]["code"] == "FIELD_TOO_LONG"

    # Trace truncation enforced at MAX_TRACE_EVENTS=5
    trace_res = client.post(
        "/api/algorithms/dijkstra",
        json={"source": "main_gate", "destination": "cse_dept", "trace": True},
    )
    assert trace_res.status_code == 200
    data = trace_res.get_json()["data"]
    assert len(data["execution_trace"]) == 5
    assert data["trace_truncated"] is True


def test_restricted_cors_and_production_config_defaults():
    app = create_app(
        "production",
        config_overrides={
            "ALLOWED_ORIGINS": ["https://raahi.example.edu"],
            "RATELIMIT_ENABLED": False,
        },
    )
    assert app.config["DEBUG"] is False
    assert app.config["TESTING"] is False
    assert app.config["TRUSTED_PROXY_COUNT"] >= 1

    client = app.test_client()
    allowed = client.get(
        "/api/health", headers={"Origin": "https://raahi.example.edu"}
    )
    assert allowed.headers.get("Access-Control-Allow-Origin") == "https://raahi.example.edu"

    disallowed = client.get("/api/health", headers={"Origin": "https://evil.example.com"})
    assert disallowed.headers.get("Access-Control-Allow-Origin") is None
