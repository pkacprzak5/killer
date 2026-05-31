from __future__ import annotations

import random
import string
from datetime import datetime
from typing import Iterable, List

import secrets

from sqlalchemy import inspect, text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from werkzeug.security import check_password_hash, generate_password_hash

from .extensions import db
from .utils.datetime import isoformat_utc


def generate_player_code(length: int = 10) -> str:
    alphabet = string.ascii_uppercase + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(length))


class GameState(db.Model):
    __tablename__ = "game_state"

    id: Mapped[int] = mapped_column(primary_key=True)
    registration_open: Mapped[bool] = mapped_column(default=True, nullable=False)
    closed_at: Mapped[datetime | None]

    @classmethod
    def bootstrap(cls) -> "GameState":
        instance = cls.query.first()
        if not instance:
            instance = cls()
            db.session.add(instance)
            db.session.flush()
        return instance


class EliminationEvent(db.Model):
    __tablename__ = "elimination_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    attacker_id: Mapped[int] = mapped_column(db.ForeignKey("users.id"), nullable=False)
    victim_id: Mapped[int] = mapped_column(db.ForeignKey("users.id"), nullable=False)
    occurred_at: Mapped[datetime] = mapped_column(default=datetime.utcnow, nullable=False)

    attacker: Mapped["User"] = relationship(
        "User", foreign_keys=[attacker_id], back_populates="eliminations"
    )
    victim: Mapped["User"] = relationship(
        "User", foreign_keys=[victim_id], back_populates="eliminated_events"
    )


class User(db.Model):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(db.String(255), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(db.String(255), nullable=False)
    nickname: Mapped[str] = mapped_column(db.String(80), unique=True, nullable=False)
    code: Mapped[str] = mapped_column(db.String(16), unique=True, nullable=False)
    is_admin: Mapped[bool] = mapped_column(default=False, nullable=False)
    current_target_id: Mapped[int | None] = mapped_column(
        db.ForeignKey("users.id"), nullable=True
    )
    eliminations_count: Mapped[int] = mapped_column(default=0, nullable=False)
    eliminated_at: Mapped[datetime | None]
    eliminated_by_user_id: Mapped[int | None] = mapped_column(
        db.ForeignKey("users.id"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        default=datetime.utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    current_target: Mapped["User"] = relationship(
        "User",
        remote_side=[id],
        backref="targeted_by",
        foreign_keys=[current_target_id],
        post_update=True,
        uselist=False,
    )
    eliminated_by: Mapped["User"] = relationship(
        "User",
        remote_side=[id],
        foreign_keys=[eliminated_by_user_id],
        uselist=False,
    )
    eliminations: Mapped[List["EliminationEvent"]] = relationship(
        "EliminationEvent",
        foreign_keys=[EliminationEvent.attacker_id],
        back_populates="attacker",
        cascade="all, delete-orphan",
    )
    eliminated_events: Mapped[List["EliminationEvent"]] = relationship(
        "EliminationEvent",
        foreign_keys=[EliminationEvent.victim_id],
        back_populates="victim",
        cascade="all, delete-orphan",
    )

    @property
    def is_eliminated(self) -> bool:
        return self.eliminated_at is not None

    def set_password(self, password: str) -> None:
        self.password_hash = generate_password_hash(password)

    def check_password(self, password: str) -> bool:
        return check_password_hash(self.password_hash, password)

    def mark_eliminated(self, attacker: "User") -> None:
        self.eliminated_at = datetime.utcnow()
        self.eliminated_by = attacker
        self.current_target = None


def ensure_game_state() -> None:
    db.create_all()
    ensure_password_hash_schema()
    GameState.bootstrap()
    db.session.commit()


def ensure_password_hash_schema() -> None:
    inspector = inspect(db.engine)
    if not inspector.has_table("users"):
        return

    columns = {column["name"] for column in inspector.get_columns("users")}
    if "password_hash" not in columns:
        db.session.execute(text("ALTER TABLE users ADD COLUMN password_hash VARCHAR(255)"))

    if "password_plain" in columns:
        rows = db.session.execute(
            text(
                "SELECT id, password_plain FROM users "
                "WHERE password_hash IS NULL AND password_plain IS NOT NULL"
            )
        )
        for user_id, password_plain in rows:
            db.session.execute(
                text("UPDATE users SET password_hash = :password_hash WHERE id = :id"),
                {
                    "id": user_id,
                    "password_hash": generate_password_hash(password_plain),
                },
            )
        db.session.execute(
            text(
                "UPDATE users SET password_plain = :placeholder "
                "WHERE password_plain IS NOT NULL"
            ),
            {"placeholder": "[migrated-to-password-hash]"},
        )


def active_players() -> Iterable[User]:
    return (
        User.query.filter(User.eliminated_at.is_(None))
        .order_by(User.created_at.asc())
        .all()
    )


def assign_targets() -> None:
    players = list(active_players())
    if len(players) < 2:
        for player in players:
            player.current_target = None
        return

    random.shuffle(players)
    for player in players:
        player.current_target = None
    for idx, player in enumerate(players):
        next_player = players[(idx + 1) % len(players)]
        if next_player == player:
            continue
        player.current_target = next_player


def record_elimination(attacker: User, victim: User) -> EliminationEvent:
    inherited_target = victim.current_target
    event = EliminationEvent(attacker=attacker, victim=victim)
    victim.mark_eliminated(attacker)
    attacker.eliminations_count = (attacker.eliminations_count or 0) + 1

    if (
        inherited_target
        and inherited_target != attacker
        and not inherited_target.is_eliminated
    ):
        attacker.current_target = inherited_target
    else:
        attacker.current_target = None

    db.session.add(event)
    db.session.flush()

    return event


def active_leaderboard() -> list[dict[str, str | int]]:
    players = (
        User.query.filter(User.eliminated_at.is_(None))
        .order_by(User.eliminations_count.desc(), User.nickname.asc())
        .all()
    )
    return [
        {
            "nickname": player.nickname,
            "eliminations": player.eliminations_count,
            "email": player.email,
        }
        for player in players
    ]


def full_leaderboard() -> list[dict[str, str | int | None]]:
    players = (
        User.query.order_by(User.eliminations_count.desc(), User.nickname.asc()).all()
    )
    return [
        {
            "nickname": player.nickname,
            "eliminations": player.eliminations_count,
            "eliminated_at": isoformat_utc(player.eliminated_at),
            "eliminated_by": player.eliminated_by.nickname
            if player.eliminated_by
            else None,
            "active": not player.is_eliminated,
        }
        for player in players
    ]


def recent_eliminations(limit: int = 10) -> list[dict[str, str]]:
    events = (
        EliminationEvent.query.order_by(EliminationEvent.occurred_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "attacker": event.attacker.nickname,
            "victim": event.victim.nickname,
            "occurredAt": isoformat_utc(event.occurred_at),
        }
        for event in events
    ]
