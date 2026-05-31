from __future__ import annotations

import sqlite3

from werkzeug.security import check_password_hash

from app import create_app
from app.extensions import db
from app.models import GameState, User


def register(client, email, nickname, password="secret123"):
    response = client.post(
        "/api/auth/register",
        json={"email": email, "password": password, "nickname": nickname},
    )
    assert response.status_code == 200, response.get_json()
    return response.get_json()["user"]


def logout(client):
    client.post("/api/auth/logout")


def login(client, email, password="secret123"):
    response = client.post(
        "/api/auth/login", json={"email": email, "password": password}
    )
    assert response.status_code == 200
    return response.get_json()["user"]


def test_registration_flow_and_game_state(client):
    admin = register(client, "admin@example.com", "Director")
    assert admin["isAdmin"]

    logout(client)
    register(client, "alice@example.com", "Alice")
    logout(client)
    register(client, "bob@example.com", "Bob")

    state_response = client.get("/api/game/state")
    assert state_response.status_code == 200
    assert state_response.get_json()["registrationOpen"] is True

    # Close registration as admin
    logout(client)
    login(client, "admin@example.com")
    close_response = client.post("/api/admin/close-registration")
    assert close_response.status_code == 200
    assert close_response.get_json()["registrationOpen"] is False

    # Ensure registration refuses new users
    logout(client)
    response = client.post(
        "/api/auth/register",
        json={
            "email": "charlie@example.com",
            "password": "secret123",
            "nickname": "Charlie",
        },
    )
    assert response.status_code == 403


def test_registration_hashes_password_and_login_verifies_hash(client):
    register(client, "alice@example.com", "Alice", password="secret123")

    with client.application.app_context():
        user = User.query.filter_by(email="alice@example.com").one()
        assert user.password_hash != "secret123"
        assert check_password_hash(user.password_hash, "secret123")

    logout(client)
    login(client, "alice@example.com", password="secret123")


def test_startup_migrates_legacy_plaintext_passwords(tmp_path):
    db_path = tmp_path / "legacy.db"
    connection = sqlite3.connect(db_path)
    connection.execute(
        """
        CREATE TABLE users (
            id INTEGER PRIMARY KEY,
            email VARCHAR(255) UNIQUE NOT NULL,
            password_plain VARCHAR(255) NOT NULL,
            nickname VARCHAR(80) UNIQUE NOT NULL,
            code VARCHAR(16) UNIQUE NOT NULL,
            is_admin BOOLEAN NOT NULL,
            current_target_id INTEGER,
            eliminations_count INTEGER NOT NULL,
            eliminated_at DATETIME,
            eliminated_by_user_id INTEGER,
            created_at DATETIME NOT NULL,
            updated_at DATETIME NOT NULL
        )
        """
    )
    connection.execute(
        """
        INSERT INTO users (
            email, password_plain, nickname, code, is_admin,
            eliminations_count, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        """,
        ("legacy@example.com", "secret123", "Legacy", "ABCDEFGHIJ", False, 0),
    )
    connection.commit()
    connection.close()

    create_app(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": f"sqlite:///{db_path}",
            "CORS_ORIGINS": ["http://localhost"],
            "SECRET_KEY": "test",
        }
    )

    connection = sqlite3.connect(db_path)
    password_plain, password_hash = connection.execute(
        "SELECT password_plain, password_hash FROM users WHERE email = ?",
        ("legacy@example.com",),
    ).fetchone()
    connection.close()

    assert password_plain == "[migrated-to-password-hash]"
    assert password_hash != "secret123"
    assert check_password_hash(password_hash, "secret123")


def test_target_assignment_is_single_closed_loop(client):
    admin = register(client, "admin@example.com", "Director")
    logout(client)
    for email, nickname in [
        ("alice@example.com", "Alice"),
        ("bob@example.com", "Bob"),
        ("charlie@example.com", "Charlie"),
        ("dana@example.com", "Dana"),
    ]:
        register(client, email, nickname)
        logout(client)

    login(client, admin["email"])
    close_response = client.post("/api/admin/close-registration")
    assert close_response.status_code == 200

    with client.application.app_context():
        players = User.query.filter(User.eliminated_at.is_(None)).all()
        target_ids = [player.current_target_id for player in players]

        assert all(target_id is not None for target_id in target_ids)
        assert len(set(target_ids)) == len(players)
        assert all(player.current_target_id != player.id for player in players)

        visited = set()
        current = players[0]
        for _ in range(len(players)):
            assert current.id not in visited
            visited.add(current.id)
            current = current.current_target

        assert current.id == players[0].id
        assert len(visited) == len(players)


def test_elimination_transfers_victim_target_to_attacker(client):
    register(client, "admin@example.com", "Director")
    logout(client)
    register(client, "alice@example.com", "Alice")
    logout(client)
    register(client, "bob@example.com", "Bob")
    logout(client)
    register(client, "charlie@example.com", "Charlie")
    logout(client)
    register(client, "dana@example.com", "Dana")

    with client.application.app_context():
        admin = User.query.filter_by(nickname="Director").one()
        alice = User.query.filter_by(nickname="Alice").one()
        bob = User.query.filter_by(nickname="Bob").one()
        charlie = User.query.filter_by(nickname="Charlie").one()
        dana = User.query.filter_by(nickname="Dana").one()
        state = GameState.bootstrap()
        state.registration_open = False

        admin.current_target = alice
        alice.current_target = bob
        bob.current_target = charlie
        charlie.current_target = dana
        dana.current_target = admin
        db.session.commit()

        bob_code = bob.code
        charlie_id = charlie.id

    logout(client)
    login(client, "alice@example.com")
    elimination = client.post("/api/game/eliminate", json={"code": bob_code})
    assert elimination.status_code == 200
    assert elimination.get_json()["nextTarget"]["nickname"] == "Charlie"

    with client.application.app_context():
        alice = User.query.filter_by(nickname="Alice").one()
        active_players = User.query.filter(User.eliminated_at.is_(None)).all()
        target_ids = [player.current_target_id for player in active_players]

        assert alice.current_target_id == charlie_id
        assert len(set(target_ids)) == len(active_players)


def test_elimination_flow(client):
    admin = register(client, "admin@example.com", "Director")
    logout(client)
    hunter = register(client, "hunter@example.com", "Hunter")
    logout(client)
    register(client, "target@example.com", "Target")

    # Close registration
    logout(client)
    login(client, admin["email"])
    client.post("/api/admin/close-registration")

    # Login as hunter and fetch target
    logout(client)
    login(client, hunter["email"])
    target_response = client.get("/api/game/target")
    assert target_response.status_code == 200
    payload = target_response.get_json()

    assert payload["status"] == "active"
    assigned_target = payload["target"]

    with client.application.app_context():
        victim = User.query.filter_by(nickname=assigned_target["nickname"]).first()
        victim_code = victim.code
        victim_email = victim.email
        victim_name = victim.nickname

    elimination = client.post("/api/game/eliminate", json={"code": victim_code})
    assert elimination.status_code == 200
    result = elimination.get_json()
    assert result["event"]["victim"] == victim_name
    assert result["player"]["eliminations"] == 1

    # Victim logs in and sees eliminated status
    logout(client)
    login(client, victim_email)
    status_response = client.get("/api/game/target")
    assert status_response.status_code == 200
    assert status_response.get_json()["status"] == "eliminated"

    # Leaderboard reflects elimination
    leaderboard = client.get("/api/leaderboard/all").get_json()
    rankings = leaderboard["players"]
    hunter_entry = next(entry for entry in rankings if entry["nickname"] == "Hunter")
    target_entry = next(entry for entry in rankings if entry["nickname"] == victim_name)
    assert hunter_entry["eliminations"] == 1
    assert target_entry["active"] is False
