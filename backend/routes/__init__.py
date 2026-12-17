"""Flask Blueprint registration for RAAHI REST API."""

from __future__ import annotations

from flask import Flask

from .algorithm_routes import algorithm_bp
from .graph_routes import graph_bp
from .health_routes import health_bp
from .location_routes import location_bp
from .navigation_routes import navigation_bp
from .personal_routes import personal_bp


def register_blueprints(app: Flask) -> None:
    """Register all REST API blueprints on the Flask application."""
    app.register_blueprint(health_bp)
    app.register_blueprint(location_bp)
    app.register_blueprint(graph_bp)
    app.register_blueprint(navigation_bp)
    app.register_blueprint(algorithm_bp)
    app.register_blueprint(personal_bp)
