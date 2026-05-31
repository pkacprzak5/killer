from __future__ import annotations

from functools import wraps
from typing import Callable, TypeVar

from flask import abort, g, session

from ..models import User
from ..extensions import db

F = TypeVar("F", bound=Callable[..., object])


def get_current_user() -> User | None:
    user_id = session.get("user_id")
    if not user_id:
        return None
    return db.session.get(User, user_id)


def login_required(fn: F) -> F:
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = get_current_user()
        if not user:
            abort(401, description="Authentication required.")
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper  # type: ignore[return-value]


def admin_required(fn: F) -> F:
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = get_current_user()
        if not user or not user.is_admin:
            abort(403, description="Admin access required.")
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper  # type: ignore[return-value]
