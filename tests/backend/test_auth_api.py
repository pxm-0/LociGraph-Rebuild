import asyncio
import os

import pytest
import pytest_asyncio
from redis.asyncio import Redis

from backend.app.auth.login_limit import LOGIN_ATTEMPTS_KEY, MAX_ATTEMPTS, WINDOW_SECONDS


@pytest_asyncio.fixture(autouse=True)
async def redis():
    async with Redis.from_url(os.environ["REDIS_URL"]) as conn:
        await conn.delete(LOGIN_ATTEMPTS_KEY)
        yield conn
        await conn.delete(LOGIN_ATTEMPTS_KEY)


async def _login(client, password=None):
    password = password or os.environ["LOCIGRAPH_PASSWORD"]
    return await client.post("/auth/login", json={"password": password})


async def _status_with_token(client, token):
    client.cookies.clear()
    r = await client.get("/auth/me", headers={"Cookie": f"locigraph_token={token}"})
    return r.status_code


@pytest.mark.asyncio
async def test_login_sets_cookie_and_logout_clears(client, seeded_user):
    r = await client.post("/auth/login", json={"password": os.environ["LOCIGRAPH_PASSWORD"]})
    assert r.status_code == 200
    assert r.json()["user_id"] == str(seeded_user)
    assert "locigraph_token" in r.cookies

    r2 = await client.post("/auth/logout")
    assert r2.status_code == 200


@pytest.mark.asyncio
async def test_login_wrong_password_401(client, seeded_user):
    r = await client.post("/auth/login", json={"password": "nope"})
    assert r.status_code == 401


@pytest.mark.asyncio
async def test_protected_route_requires_cookie(client):
    r = await client.get("/auth/me")
    assert r.status_code == 401


@pytest.mark.asyncio
async def test_login_is_refused_after_too_many_attempts(client, seeded_user):
    for _ in range(MAX_ATTEMPTS):
        assert (await _login(client, "nope")).status_code == 401

    # Forged addresses do not help, and neither does the right password.
    r = await client.post(
        "/auth/login",
        json={"password": os.environ["LOCIGRAPH_PASSWORD"]},
        headers={"X-Forwarded-For": "203.0.113.9"},
    )
    assert r.status_code == 429
    assert r.json()["detail"] == "Too many sign-in attempts. Try again in 15 minutes."
    assert 0 < int(r.headers["Retry-After"]) <= WINDOW_SECONDS
    assert "locigraph_token" not in r.cookies


@pytest.mark.asyncio
async def test_parallel_guesses_cannot_pass_the_limit(client, seeded_user):
    replies = await asyncio.gather(*(_login(client, "nope") for _ in range(MAX_ATTEMPTS + 5)))
    statuses = [r.status_code for r in replies]
    assert statuses.count(401) == MAX_ATTEMPTS
    assert statuses.count(429) == 5


@pytest.mark.asyncio
async def test_refused_attempts_do_not_extend_the_wait(client, seeded_user, redis):
    await redis.set(LOGIN_ATTEMPTS_KEY, MAX_ATTEMPTS, ex=30)
    r = await _login(client)
    assert r.status_code == 429
    assert r.json()["detail"].endswith("in 1 minute.")
    assert await redis.ttl(LOGIN_ATTEMPTS_KEY) <= 30


@pytest.mark.asyncio
async def test_a_successful_login_clears_the_count(client, seeded_user, redis):
    await _login(client, "nope")
    assert await redis.get(LOGIN_ATTEMPTS_KEY) == b"1"
    assert (await _login(client)).status_code == 200
    assert await redis.get(LOGIN_ATTEMPTS_KEY) is None


@pytest.mark.asyncio
async def test_login_is_refused_when_attempts_cannot_be_counted(client, seeded_user, monkeypatch):
    monkeypatch.setenv("REDIS_URL", "redis://127.0.0.1:1")
    r = await _login(client)
    assert r.status_code == 503
    assert "locigraph_token" not in r.cookies


@pytest.mark.asyncio
async def test_logout_ends_a_copied_token(client, seeded_user):
    copied = (await _login(client)).cookies["locigraph_token"]
    assert await _status_with_token(client, copied) == 200

    r = await client.post("/auth/logout", headers={"Cookie": f"locigraph_token={copied}"})
    assert r.status_code == 200
    assert await _status_with_token(client, copied) == 401


@pytest.mark.asyncio
async def test_an_ended_or_missing_token_cannot_sign_the_owner_out(client, seeded_user):
    old = (await _login(client)).cookies["locigraph_token"]
    await client.post("/auth/logout")
    new = (await _login(client)).cookies["locigraph_token"]

    client.cookies.clear()
    for headers in ({}, {"Cookie": f"locigraph_token={old}"}, {"Cookie": "locigraph_token=junk"}):
        assert (await client.post("/auth/logout", headers=headers)).status_code == 200
    assert await _status_with_token(client, new) == 200


@pytest.mark.asyncio
async def test_login_without_a_json_content_type_is_refused_and_not_counted(
    client, seeded_user, redis
):
    for headers, status in (({}, 415), ({"Content-Type": "text/plain"}, 422)):
        r = await client.post("/auth/login", content=b'{"password": "x"}', headers=headers)
        assert r.status_code == status
    assert await redis.get(LOGIN_ATTEMPTS_KEY) is None
