from __future__ import annotations

from redis.asyncio import Redis

MAX_ATTEMPTS = 10
WINDOW_SECONDS = 15 * 60

# One counter for the whole app, because there is one account to guess. The caller's address
# cannot be used: the backend port is published next to Caddy, so X-Forwarded-For can be
# forged, and behind another proxy every caller has the same address.
LOGIN_ATTEMPTS_KEY = "locigraph:login-attempts"


def _connect(redis_url: str) -> Redis:
    client: Redis = Redis.from_url(redis_url, socket_connect_timeout=2, socket_timeout=2)
    return client


async def count_login_attempt(redis_url: str) -> int:
    """Count an attempt before its password is checked, so parallel guesses cannot slip past.

    Returns 0 if the attempt may go ahead, else the seconds until the next one may.
    """
    async with _connect(redis_url) as redis, redis.pipeline(transaction=True) as pipe:
        pipe.set(LOGIN_ATTEMPTS_KEY, 0, ex=WINDOW_SECONDS, nx=True)
        pipe.incr(LOGIN_ATTEMPTS_KEY)
        pipe.ttl(LOGIN_ATTEMPTS_KEY)
        _, attempts, seconds_left = await pipe.execute()
    return max(int(seconds_left), 1) if attempts > MAX_ATTEMPTS else 0


async def clear_login_attempts(redis_url: str) -> None:
    async with _connect(redis_url) as redis:
        await redis.delete(LOGIN_ATTEMPTS_KEY)
