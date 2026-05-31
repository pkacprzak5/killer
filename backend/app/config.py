import os
from pathlib import Path


class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-change-me")
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", "sqlite:///app.db")
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@example.com")
    FRONTEND_DIST = os.getenv(
        "FRONTEND_DIST",
        str(Path(__file__).resolve().parents[2] / "frontend" / "dist"),
    )
    _CORS_ORIGINS_ENV = os.getenv("CORS_ORIGINS", "*").strip()
    if not _CORS_ORIGINS_ENV or _CORS_ORIGINS_ENV == "*":
        CORS_ORIGINS = "*"
    else:
        CORS_ORIGINS = [
            origin.strip()
            for origin in _CORS_ORIGINS_ENV.split(",")
            if origin.strip()
        ]
    SESSION_COOKIE_SAMESITE = "Lax"
    SESSION_COOKIE_HTTPONLY = True

    @staticmethod
    def resolve_database_uri(instance_path: str, uri: str) -> str:
        if uri.startswith("postgres://"):
            uri = uri.replace("postgres://", "postgresql+psycopg://", 1)
        elif uri.startswith("postgresql://"):
            uri = uri.replace("postgresql://", "postgresql+psycopg://", 1)

        if uri.startswith("sqlite:///"):
            relative_path = uri.replace("sqlite:///", "", 1)
            if relative_path in ("", ":memory:"):
                return "sqlite:///:memory:"
            db_path = Path(instance_path) / relative_path
            db_path.parent.mkdir(parents=True, exist_ok=True)
            return f"sqlite:///{db_path}"
        return uri
