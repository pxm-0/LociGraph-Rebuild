from __future__ import annotations

import os

import pytest

from kernel.ai.model_choice import model_for
from kernel.db.model_choices import ModelChoiceRepository
from kernel.db.session import session


async def _login(client):  # type: ignore[no-untyped-def]
    await client.post("/auth/login", json={"password": os.environ["LOCIGRAPH_PASSWORD"]})


async def _model(client, job):  # type: ignore[no-untyped-def]
    body = (await client.get("/settings/models")).json()
    return next(entry for entry in body["jobs"] if entry["job"] == job)


@pytest.mark.asyncio
async def test_choosing_a_model_and_returning_to_the_default(client, seeded_user, monkeypatch):  # type: ignore[no-untyped-def]
    monkeypatch.setenv("OPENAI_REVISION_MODEL", "server-model")
    await _login(client)
    assert await _model(client, "revision") == {
        "job": "revision", "default_model": "server-model", "model": None,
    }

    for model in ("gpt-6-luna", "gpt-6.2-sol"):
        saved = await client.put("/settings/models/revision", json={"model": model})
        assert saved.status_code == 200
        assert (await _model(client, "revision"))["model"] == model
    assert (await _model(client, "custodian"))["model"] is None

    await client.put("/settings/models/revision", json={"model": None})
    assert (await _model(client, "revision"))["model"] is None


@pytest.mark.asyncio
async def test_rejects_unknown_models_jobs_and_visitors(client, seeded_user):  # type: ignore[no-untyped-def]
    assert (await client.get("/settings/models")).status_code == 401
    denied = await client.put("/settings/models/revision", json={"model": "gpt-6-luna"})
    assert denied.status_code == 401
    await _login(client)
    for path, body in (
        ("revision", {"model": "made-up"}),
        ("revision", {}),
        ("embedding", {"model": "gpt-6-luna"}),
    ):
        assert (await client.put(f"/settings/models/{path}", json=body)).status_code == 422


@pytest.mark.asyncio
async def test_new_conversations_record_the_chosen_model(client, seeded_user):  # type: ignore[no-untyped-def]
    await _login(client)
    await client.put("/settings/models/custodian", json={"model": "gpt-6.2-sol"})
    created = await client.post("/custodian/sessions", json={})
    assert created.json()["model"] == "gpt-6.2-sol"


@pytest.mark.asyncio
async def test_a_model_that_left_the_list_falls_back(make_user):  # type: ignore[no-untyped-def]
    user_a, user_b = await make_user(), await make_user()
    async with session(user_a) as conn:
        await ModelChoiceRepository(conn).save(user_a, "extraction", "retired-model")
        await ModelChoiceRepository(conn).save(user_a, "revision", "gpt-6-luna")
        assert await model_for(conn, "extraction", "server-model") == "server-model"
        assert await model_for(conn, "revision", "server-model") == "gpt-6-luna"
    async with session(user_b) as conn:
        assert await ModelChoiceRepository(conn).by_job() == {}
