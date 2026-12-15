from __future__ import annotations

import asyncio
from contextlib import nullcontext

import pytest

from worker.broker import HEARTBEAT_TIMEOUT_MS, get_broker, run_actor


@pytest.mark.parametrize("error", [None, ValueError("boom")])
def test_run_actor_disposes_engine_on_the_actors_own_loop(monkeypatch, error):
    # asyncpg connections can only be closed on the loop that opened them.
    loops = {}

    async def actor() -> None:
        loops["actor"] = asyncio.get_running_loop()
        if error:
            raise error

    async def fake_dispose() -> None:
        loops["dispose"] = asyncio.get_running_loop()

    monkeypatch.setattr("worker.broker.dispose_engine", fake_dispose)
    with pytest.raises(ValueError, match="boom") if error else nullcontext():
        run_actor(actor())
    assert loops["dispose"] is loops["actor"]


def test_heartbeat_timeout_exceeds_extract_claims_time_limit():
    from worker.tasks.extract_claims import EXTRACT_CLAIMS_TIME_LIMIT_MS

    assert get_broker().heartbeat_timeout == HEARTBEAT_TIMEOUT_MS
    assert HEARTBEAT_TIMEOUT_MS > EXTRACT_CLAIMS_TIME_LIMIT_MS
