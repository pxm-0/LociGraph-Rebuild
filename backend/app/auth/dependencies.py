from __future__ import annotations

from fastapi import HTTPException, Request
from jwt import InvalidTokenError

from backend.app.auth.jwt import decode_token
from backend.app.config import Settings
from kernel.db.engine import get_engine
from kernel.db.users import UserRepository


async def get_current_user(request: Request) -> str:
    token = request.cookies.get("locigraph_token")
    if not token:
        raise HTTPException(status_code=401, detail="not authenticated")
    try:
        user_id, version = decode_token(token, Settings.from_env().jwt_secret)
    except InvalidTokenError:
        raise HTTPException(status_code=401, detail="invalid token") from None
    async with get_engine().connect() as conn:
        current_version = await UserRepository(conn).get_token_version(user_id)
    if version != current_version:
        raise HTTPException(status_code=401, detail="invalid token")
    return user_id
