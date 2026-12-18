"""Flask application factory for the RAAHI Intelligent Campus Navigation API."""

from __future__ import annotations

import logging
import os
import time
import uuid
from typing import Any

from dotenv import load_dotenv
from flask import Flask, g, request
from flask_cors import CORS
from werkzeug.middleware.proxy_fix import ProxyFix

from config import get_config
from extensions import limiter
from middleware.error_handler import register_error_handlers
from routes import register_blueprints
from services.navigation_service import NavigationService
from services.supabase_service import SupabaseService

load_dotenv()

_PRIVATE_API_PREFIXES = (
    "/api/profile",
    "/api/favourites",
    "/api/saved-routes",
    "/api/history",
    "/api/preferences",
)


def _configure_logging(app: Flask) -> None:
    if not app.logger.handlers:
        handler = logging.StreamHandler()
        handler.setFormatter(
            logging.Formatter("%(asctime)s %(levelname)s [%(name)s] %(message)s")
        )
        app.logger.addHandler(handler)
    app.logger.setLevel(logging.DEBUG if app.debug else logging.INFO)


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

    _configure_logging(app)

    proxy_count = int(app.config.get("TRUSTED_PROXY_COUNT", 0) or 0)
    if proxy_count > 0:
        app.wsgi_app = ProxyFix(
            app.wsgi_app,
            x_for=proxy_count,
            x_proto=proxy_count,
            x_host=proxy_count,
        )

    allowed_origins = app.config.get("ALLOWED_ORIGINS", [])
    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": allowed_origins,
                "methods": ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
                "allow_headers": ["Content-Type", "Authorization"],
                "expose_headers": [
                    "Retry-After",
                    "X-Request-ID",
                    "X-RateLimit-Limit",
                    "X-RateLimit-Remaining",
                    "X-RateLimit-Reset",
                ],
            }
        },
    )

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

    @app.before_request
    def _start_request_tracking():
        g.request_id = uuid.uuid4().hex[:16]
        g.request_started_at = time.perf_counter()

    @app.after_request
    def _apply_security_headers_and_log(response):
        req_id = getattr(g, "request_id", uuid.uuid4().hex[:16])
        started = getattr(g, "request_started_at", None)
        duration_ms = (
            round((time.perf_counter() - started) * 1000.0, 2)
            if started is not None
            else 0.0
        )

        response.headers.setdefault("X-Request-ID", req_id)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault(
            "Referrer-Policy", "strict-origin-when-cross-origin"
        )
        response.headers.setdefault(
            "Permissions-Policy", "geolocation=(), microphone=(), camera=()"
        )

        if request.path.startswith(_PRIVATE_API_PREFIXES):
            response.headers["Cache-Control"] = "no-store"

        if not app.debug and not app.testing and request.is_secure:
            response.headers.setdefault(
                "Strict-Transport-Security",
                "max-age=31536000; includeSubDomains",
            )

        if not app.testing:
            log_msg = (
                f"req_id={req_id} method={request.method} path={request.path} "
                f"status={response.status_code} duration_ms={duration_ms}"
            )
            if response.status_code in (401, 403, 429):
                app.logger.warning(log_msg)
            else:
                app.logger.info(log_msg)

        return response

    register_blueprints(app)
    register_error_handlers(app)
    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    debug = bool(app.config.get("DEBUG", False))
    app.run(host="127.0.0.1", port=port, debug=debug)
