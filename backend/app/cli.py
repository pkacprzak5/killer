from __future__ import annotations

import click
from faker import Faker
from flask import current_app

from .extensions import db
from .models import GameState, User, assign_targets, generate_player_code


def register_cli_commands(app) -> None:
    @app.cli.command("seed")
    @click.option("--players", default=10, show_default=True, type=int)
    def seed(players: int) -> None:
        """Seed the database with fake players (for local development)."""
        fake = Faker()
        admin_email = current_app.config["ADMIN_EMAIL"]

        db.drop_all()
        db.create_all()

        admin = User(
            email=admin_email,
            nickname="Admin",
            code=generate_player_code(),
            is_admin=True,
        )
        admin.set_password("password")
        db.session.add(admin)

        for _ in range(players):
            name = fake.unique.first_name()
            user = User(
                email=f"{name.lower()}@example.com",
                nickname=name,
                code=generate_player_code(),
            )
            user.set_password("password")
            db.session.add(user)

        db.session.flush()
        GameState.bootstrap()
        assign_targets()
        db.session.commit()
        click.echo("Database seeded.")
