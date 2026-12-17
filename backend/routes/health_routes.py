"""Health check Blueprint for RAAHI backend."""

from __future__ import annotations

from datetime import datetime, timezone

from flask import Blueprint, current_app, jsonify

from utils.response_utils import error_response

health_bp = Blueprint("health", __name__, url_prefix="/api")


@health_bp.get("/health")
def health_check():
    """Return service health, navigation engine status, and graph metadata."""
    nav_service = current_app.extensions.get("navigation_service")
    if nav_service is None:
        return error_response(
            "SERVICE_UNAVAILABLE",
            "Navigation engine is not initialized.",
            status_code=503,
        )

    timestamp = datetime.now(timezone.utc).isoformat()
    service_name = current_app.config.get("APP_NAME", "raahi-backend")
    version = current_app.config.get("APP_VERSION", "0.2.0")

    health_data = {
        "service": service_name,
        "status": "ok",
        "version": version,
        "timestamp": timestamp,
        "navigation_engine_available": True,
        "dataset_type": nav_service.graph.dataset_type,
        "graph_loaded": True,
        "node_count": nav_service.graph.node_count(),
        "edge_count": nav_service.graph.edge_count(),
    }

    # Preserve top-level service/status/version fields for Phase 2 frontend compatibility
    payload = {
        "success": True,
        "data": health_data,
        "error": None,
        "meta": {},
        "service": service_name,
        "status": "ok",
        "version": version,
        "timestamp": timestamp,
    }
    return jsonify(payload), 200
