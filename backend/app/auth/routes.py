from __future__ import annotations

from flask import Blueprint, abort, current_app, jsonify, request, session
from sqlalchemy.exc import IntegrityError

from ..extensions import db
from ..models import GameState, User, generate_player_code
from ..utils.auth import get_current_user, login_required

auth_bp = Blueprint("auth", __name__)


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = (data.get("password") or "").strip()
    nickname = (data.get("nickname") or "").strip()

    if not email or not password or not nickname:
        abort(400, description="Email, password, and nickname are required.")

    state = GameState.bootstrap()
    is_admin_email = email == current_app.config["ADMIN_EMAIL"].lower()
    if not state.registration_open and not is_admin_email:
        abort(403, description="Registration is closed.")

    if User.query.filter_by(email=email).first():
        abort(400, description="Email already registered.")

    if User.query.filter_by(nickname=nickname).first():
        abort(400, description="Nickname already taken.")

    code = generate_unique_code()
    user = User(
        email=email,
        nickname=nickname,
        code=code,
        is_admin=is_admin_email,
    )
    user.set_password(password)
    db.session.add(user)

    try:
        db.session.commit()
    except IntegrityError as exc:
        db.session.rollback()
        abort(400, description=f"Unable to register: {exc.orig}")

    session["user_id"] = user.id
    return jsonify({"user": serialize_user(user)})


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = (data.get("password") or "").strip()

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        abort(401, description="Invalid credentials.")

    session["user_id"] = user.id
    return jsonify({"user": serialize_user(user)})


@auth_bp.post("/logout")
@login_required
def logout():
    session.pop("user_id", None)
    return jsonify({"message": "Logged out."})


@auth_bp.get("/me")
def me():
    user = get_current_user()
    if not user:
        abort(401, description="Not authenticated.")
    return jsonify({"user": serialize_user(user)})


def serialize_user(user: User) -> dict[str, object]:
    return {
        "id": user.id,
        "email": user.email,
        "nickname": user.nickname,
        "code": user.code,
        "isAdmin": user.is_admin,
        "eliminations": user.eliminations_count,
        "eliminated": user.is_eliminated,
        "currentTargetId": user.current_target_id,
    }


def generate_unique_code() -> str:
    while True:
        candidate = generate_player_code()
        if not User.query.filter_by(code=candidate).first():
            return candidate
