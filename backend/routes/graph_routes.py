"""Graph data Blueprint for map and topology visualization."""

from __future__ import annotations

from flask import Blueprint, current_app

from extensions import limiter
from utils.response_utils import error_response, success_response

graph_bp = Blueprint("graph", __name__, url_prefix="/api")


def _rate_limit_default() -> str:
    return current_app.config.get("RATE_LIMIT_DEFAULT", "120 per minute")


@graph_bp.get("/graph")
@limiter.limit(_rate_limit_default)
def get_graph():
    """Return full campus graph topology, pathway geometry, and metadata."""
    nav_service = current_app.extensions.get("navigation_service")
    if nav_service is None:
        return error_response(
            "SERVICE_UNAVAILABLE", "Navigation engine unavailable.", status_code=503
        )

    graph_data = nav_service.get_graph_data()
    graph_data["coordinate_system"] = "local_meters_2d"
    return success_response(
        graph_data,
        meta={"dataset_type": nav_service.graph.dataset_type},
    )
