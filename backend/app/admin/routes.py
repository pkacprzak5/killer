from __future__ import annotations

from datetime import datetime

from flask import Blueprint, jsonify

from ..extensions import db
from ..models import GameState, User, assign_targets
from ..utils.auth import admin_required
from ..utils.datetime import isoformat_utc

admin_bp = Blueprint("admin", __name__)


@admin_bp.post("/close-registration")
@admin_required
def close_registration():
    state = GameState.bootstrap()
    if not state.registration_open:
        return jsonify(
            {
                "registrationOpen": state.registration_open,
                "closedAt": isoformat_utc(state.closed_at),
            }
        )

    state.registration_open = False
    state.closed_at = datetime.utcnow()
    assign_targets()
    db.session.commit()
    return jsonify(
        {
            "registrationOpen": state.registration_open,
            "closedAt": isoformat_utc(state.closed_at),
        }
    )


@admin_bp.get("/players")
@admin_required
def players():
    players = (
        User.query.order_by(User.eliminations_count.desc(), User.nickname.asc()).all()
    )
    return jsonify(
        {
            "players": [
                {
                    "id": player.id,
                    "email": player.email,
                    "nickname": player.nickname,
                    "code": player.code,
                    "isAdmin": player.is_admin,
                    "eliminated": player.is_eliminated,
                    "currentTarget": player.current_target.nickname
                    if player.current_target
                    else None,
                }
                for player in players
            ]
        }
    )


@admin_bp.post("/targets/reassign")
@admin_required
def reassign_targets():
    assign_targets()
    db.session.commit()
    return jsonify({"message": "Targets reassigned."})
