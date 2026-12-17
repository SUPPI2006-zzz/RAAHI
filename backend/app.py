"""Flask application factory for the RAAHI Intelligent Campus Navigation API."""

from __future__ import annotations

import os
from typing import Any

from dotenv import load_dotenv
from flask import Flask
from flask_cors import CORS

from config import get_config
from extensions import limiter
from middleware.error_handler import register_error_handlers
from routes import register_blueprints
from services.navigation_service import NavigationService
from services.supabase_service import SupabaseService

load_dotenv()


def create_app(
    config_name: str | None = None,
    *,
    config_overrides: dict[str, Any] | None = None,
    navigation_service: NavigationService | None = None,
    supabase_service: SupabaseService | None = None,
) -> Flask:
    """Create and configure the RAAHI Flask application instance."""
    app = Flask(__name__)
    config_cls = get_config(config_name)
    app.config.from_object(config_cls)

    if config_overrides:
        app.config.update(config_overrides)

    allowed_origins = app.config.get("ALLOWED_ORIGINS", [])
    CORS(app, resources={r"/api/*": {"origins": allowed_origins}})

    limiter.init_app(app)

    if navigation_service is not None:
        app.extensions["navigation_service"] = navigation_service
    else:
        dataset_path = app.config["DATASET_PATH"]
        app.extensions["navigation_service"] = NavigationService.from_json_file(
            dataset_path
        )

    if supabase_service is not None:
        app.extensions["supabase_service"] = supabase_service
    else:
        app.extensions["supabase_service"] = SupabaseService(
            app.config.get("SUPABASE_URL", ""),
            app.config.get("SUPABASE_PUBLISHABLE_KEY", ""),
        )

    register_blueprints(app)
    register_error_handlers(app)
    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    debug = bool(app.config.get("DEBUG", False))
    app.run(host="127.0.0.1", port=port, debug=debug)
