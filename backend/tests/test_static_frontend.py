from __future__ import annotations

from app import create_app


def test_serves_frontend_index_and_spa_routes(tmp_path):
    frontend_dist = tmp_path / "dist"
    frontend_dist.mkdir()
    (frontend_dist / "index.html").write_text("<html>Killer app</html>")

    app = create_app(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
            "CORS_ORIGINS": ["http://localhost"],
            "FRONTEND_DIST": str(frontend_dist),
            "SECRET_KEY": "test",
        }
    )

    client = app.test_client()

    index_response = client.get("/")
    assert index_response.status_code == 200
    assert b"Killer app" in index_response.data

    spa_response = client.get("/dashboard")
    assert spa_response.status_code == 200
    assert b"Killer app" in spa_response.data

    api_response = client.get("/api/game/state")
    assert api_response.status_code == 200
