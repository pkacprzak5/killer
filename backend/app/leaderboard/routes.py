from __future__ import annotations

from flask import Blueprint, jsonify

from ..models import active_leaderboard, full_leaderboard, recent_eliminations

leaderboard_bp = Blueprint("leaderboard", __name__)


@leaderboard_bp.get("/active")
def active():
    return jsonify({"players": active_leaderboard()})


@leaderboard_bp.get("/all")
def all_players():
    return jsonify({"players": full_leaderboard()})


@leaderboard_bp.get("/recent")
def recent():
    return jsonify({"events": recent_eliminations()})
