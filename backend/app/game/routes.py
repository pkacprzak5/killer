from __future__ import annotations

from flask import Blueprint, abort, jsonify, request

from ..extensions import db
from ..models import GameState, User, record_elimination
from ..utils.auth import get_current_user, login_required
from ..utils.datetime import isoformat_utc

game_bp = Blueprint("game", __name__)


@game_bp.get("/state")
def state():
    state = GameState.bootstrap()
    return jsonify(
        {
            "registrationOpen": state.registration_open,
            "closedAt": isoformat_utc(state.closed_at),
        }
    )


@game_bp.get("/me")
@login_required
def my_status():
    user = get_current_user()
    return jsonify({"player": serialize_player(user)})


@game_bp.get("/target")
@login_required
def current_target():
    user = get_current_user()
    if user.is_eliminated:
        return jsonify({"status": "eliminated", "player": serialize_player(user)})

    target = user.current_target
    if not target:
        active_remaining = User.query.filter(User.eliminated_at.is_(None)).count()
        if active_remaining == 1:
            return jsonify(
                {
                    "status": "victory",
                    "player": serialize_player(user),
                    "message": "You outlasted every operative. Enjoy the win!",
                }
            )
        return jsonify(
            {
                "status": "waiting",
                "player": serialize_player(user),
                "message": "No target assigned yet.",
            }
        )

    return jsonify(
        {
            "status": "active",
            "player": serialize_player(user),
            "target": serialize_target(target),
        }
    )


@game_bp.post("/eliminate")
@login_required
def eliminate():
    user = get_current_user()
    if user.is_eliminated:
        abort(403, description="Eliminated players cannot perform actions.")

    state = GameState.bootstrap()
    if state.registration_open:
        abort(
            400,
            description="Hold tight—eliminations unlock once control closes registration.",
        )

    data = request.get_json(silent=True) or {}
    code = (data.get("code") or "").strip().upper()
    if not code:
        abort(
            400,
            description="Enter your target's full 10-character code before reporting.",
        )

    victim = User.query.filter_by(code=code).first()
    if not victim:
        abort(404, description="We couldn't find an operative with that code. Double-check and try again.")

    if victim.is_eliminated:
        abort(
            400,
            description="Too late—another agent already claimed that target.",
        )

    if user.current_target_id != victim.id:
        abort(
            400,
            description="That code isn't in your dossier. Report only your assigned target.",
        )

    event = record_elimination(user, victim)
    db.session.commit()

    refreshed_user = get_current_user()
    response = {
        "message": f"You eliminated {victim.nickname}.",
        "event": {
            "attacker": event.attacker.nickname,
            "victim": event.victim.nickname,
            "occurredAt": isoformat_utc(event.occurred_at),
        },
        "player": serialize_player(refreshed_user),
    }

    if refreshed_user.current_target:
        response["nextTarget"] = serialize_target(refreshed_user.current_target)

    return jsonify(response)


def serialize_player(user: User) -> dict[str, object]:
    return {
        "id": user.id,
        "email": user.email,
        "nickname": user.nickname,
        "code": user.code,
        "eliminations": user.eliminations_count,
        "eliminated": user.is_eliminated,
        "eliminatedBy": user.eliminated_by.nickname if user.eliminated_by else None,
        "eliminatedAt": isoformat_utc(user.eliminated_at),
        "isAdmin": user.is_admin,
        "currentTargetId": user.current_target_id,
    }


def serialize_target(target: User) -> dict[str, object]:
    return {
        "id": target.id,
        "nickname": target.nickname,
    }
