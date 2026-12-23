from __future__ import annotations

from datetime import datetime, timedelta

import jwt

_ALG = "HS256"


def create_token(
    user_id: str, secret: str, *, version: int, now: datetime, ttl_days: int = 7
) -> str:
    payload = {"sub": user_id, "ver": version, "iat": now, "exp": now + timedelta(days=ttl_days)}
    return jwt.encode(payload, secret, algorithm=_ALG)


def decode_token(token: str, secret: str) -> tuple[str, int]:
    """Return the user id and the token version the token was issued at."""
    payload = jwt.decode(token, secret, algorithms=[_ALG])
    # Tokens issued before versions existed have no "ver"; every user started at 0.
    return str(payload["sub"]), int(payload.get("ver", 0))
