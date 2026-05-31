from __future__ import annotations

from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from flask import Flask, abort, send_from_directory
from flask_cors import CORS

from .config import Config
from .extensions import db, migrate


def create_app(config_overrides: dict[str, Any] | None = None) -> Flask:
    load_dotenv()

    app = Flask(__name__, instance_relative_config=True, static_folder=None)
    app.config.from_object(Config)

    if config_overrides:
        app.config.update(config_overrides)

    resolved_uri = Config.resolve_database_uri(
        app.instance_path, app.config["SQLALCHEMY_DATABASE_URI"]
    )
    app.config["SQLALCHEMY_DATABASE_URI"] = resolved_uri

    db.init_app(app)
    migrate.init_app(app, db)
    cors_origins = app.config["CORS_ORIGINS"]
    CORS(
        app,
        supports_credentials=True,
        origins=cors_origins,
        resources={r"/*": {"origins": cors_origins}},
    )

    register_blueprints(app)
    register_frontend_routes(app)
    register_shellcontext(app)
    register_cli(app)

    with app.app_context():
        from .models import ensure_game_state

        ensure_game_state()

    return app


def register_blueprints(app: Flask) -> None:
    from .auth.routes import auth_bp
    from .game.routes import game_bp
    from .leaderboard.routes import leaderboard_bp
    from .admin.routes import admin_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(game_bp, url_prefix="/api/game")
    app.register_blueprint(leaderboard_bp, url_prefix="/api/leaderboard")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")


def register_frontend_routes(app: Flask) -> None:
    frontend_dist = Path(app.config["FRONTEND_DIST"])

    @app.get("/")
    def frontend_index():
        return serve_frontend_path("")

    @app.get("/<path:path>")
    def frontend_path(path: str):
        if path.startswith("api/"):
            abort(404)
        return serve_frontend_path(path)

    def serve_frontend_path(path: str):
        if not frontend_dist.exists():
            abort(404)

        requested = frontend_dist / path
        if path and requested.is_file():
            return send_from_directory(frontend_dist, path)

        index = frontend_dist / "index.html"
        if index.is_file():
            return send_from_directory(frontend_dist, "index.html")

        abort(404)


def register_shellcontext(app: Flask) -> None:
    from . import models  # noqa: WPS433

    def shell_context() -> dict[str, Any]:
        return {"db": db, **models.__dict__}

    app.shell_context_processor(shell_context)


def register_cli(app: Flask) -> None:
    from .cli import register_cli_commands

    register_cli_commands(app)
