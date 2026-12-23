from __future__ import annotations

import logging
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from jwt import InvalidTokenError
from pydantic import BaseModel
from redis.exceptions import RedisError

from backend.app.auth.dependencies import get_current_user
from backend.app.auth.jwt import create_token, decode_token
from backend.app.auth.login_limit import clear_login_attempts, count_login_attempt
from backend.app.config import Settings
from kernel.auth.passwords import verify_password
from kernel.db.engine import get_engine
from kernel.db.users import UserRepository

logger = logging.getLogger(__name__)

router = APIRouter()


class LoginBody(BaseModel):
    password: str


@router.post("/auth/login")
async def login(body: LoginBody, request: Request, response: Response) -> dict[str, str]:
    # FastAPI also parses a body sent without a content type, which any web page can send
    # here from the owner's browser. Naming JSON makes the browser ask first, and be refused.
    if request.headers.get("content-type", "").split(";")[0].strip().lower() != "application/json":
        raise HTTPException(status_code=415, detail="Send the password as application/json.")
    settings = Settings.from_env()
    try:
        wait_seconds = await count_login_attempt(settings.redis_url)
    except RedisError as exc:
        logger.exception("Could not count a sign-in attempt")
        raise HTTPException(
            status_code=503, detail="Sign-in is not available right now. Try again soon."
        ) from exc
    if wait_seconds:
        logger.warning("Sign-in refused: too many attempts")
        minutes = (wait_seconds + 59) // 60
        raise HTTPException(
            status_code=429,
            detail="Too many sign-in attempts. Try again in "
            f"{minutes} minute{'' if minutes == 1 else 's'}.",
            headers={"Retry-After": str(wait_seconds)},
        )
    engine = get_engine()
    async with engine.begin() as conn:
        repo = UserRepository(conn)
        user = await repo.get_by_email(settings.locigraph_email)
        stored_hash = await repo.verify_password_hash(settings.locigraph_email)
        version = await repo.get_token_version(user.id) if user else None
    if (
        user is None
        or stored_hash is None
        or version is None
        or not verify_password(body.password, stored_hash)
    ):
        raise HTTPException(status_code=401, detail="invalid credentials")
    try:
        await clear_login_attempts(settings.redis_url)
    except RedisError:
        # The password was right; a count left behind only expires later.
        logger.exception("Could not clear the sign-in attempts")
    token = create_token(
        str(user.id), settings.jwt_secret, version=version, now=datetime.now(UTC)
    )
    response.set_cookie(
        "locigraph_token", token, httponly=True, samesite="lax",
        secure=settings.cookie_secure, path="/",
    )
    return {"user_id": str(user.id)}


@router.post("/auth/logout")
async def logout(request: Request, response: Response) -> dict[str, str]:
    """Clear the cookie and end every token issued so far, on all devices."""
    try:
        user_id, version = decode_token(
            request.cookies.get("locigraph_token", ""), Settings.from_env().jwt_secret
        )
    except InvalidTokenError:
        pass  # no session to end; still clear the cookie
    else:
        async with get_engine().begin() as conn:
            await UserRepository(conn).revoke_tokens(user_id, version)
    response.delete_cookie("locigraph_token", path="/")
    return {"status": "logged out"}


@router.get("/auth/me")
async def me(user_id: str = Depends(get_current_user)) -> dict[str, str]:
    return {"user_id": user_id}
