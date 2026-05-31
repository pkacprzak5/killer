from __future__ import annotations

from datetime import datetime, timezone


def isoformat_utc(value: datetime | None) -> str | None:
    """Return ISO-8601 string normalized to UTC with a trailing Z."""
    if value is None:
        return None

    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    else:
        value = value.astimezone(timezone.utc)

    return value.isoformat().replace("+00:00", "Z")
