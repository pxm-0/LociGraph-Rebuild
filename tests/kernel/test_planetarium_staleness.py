from __future__ import annotations

import pytest
from sqlalchemy import text

from kernel.db.claim_concept_edges import ClaimConceptEdgeRepository
from kernel.db.claims import ClaimRepository
from kernel.db.concept_candidates import ConceptCandidateRepository
from kernel.db.concepts import ConceptRepository
from kernel.db.contradictions import ContradictionRepository
from kernel.db.importance_signals import ImportanceSignalRepository
from kernel.db.jobs import JobRepository
from kernel.db.revisions import RevisionRepository
from kernel.db.semantic_vectors import SemanticVectorRepository
from kernel.db.session import session
from kernel.planetarium import is_projection_stale
from tests.kernel.test_planetarium import _seed_concept


async def _stale(user_id) -> bool:  # type: ignore[no-untyped-def]
    async with session(user_id) as conn:
        return await is_projection_stale(conn)


# Each helper uses its own session so that now() advances between steps.
async def _start_rebuild(user_id):  # type: ignore[no-untyped-def]
    async with session(user_id) as conn:
        job = await JobRepository(conn).create(user_id, "project_planetarium")
        await JobRepository(conn).mark_running(job.id)
    return job


async def _seed(user_id, name: str = "Alpha"):  # type: ignore[no-untyped-def]
    async with session(user_id) as conn:
        return await _seed_concept(conn, user_id, name, 0.1)


async def _add_concept(user_id, name: str = "Later") -> None:  # type: ignore[no-untyped-def]
    async with session(user_id) as conn:
        await ConceptRepository(conn).create(
            user_id=user_id, concept_name=name, concept_type="entity"
        )


@pytest.mark.asyncio
async def test_not_stale_without_concepts(make_user):
    assert await _stale(await make_user()) is False


@pytest.mark.asyncio
async def test_stale_when_never_built(make_user):
    user_id = await make_user()
    await _seed(user_id)
    assert await _stale(user_id) is True


@pytest.mark.asyncio
async def test_not_stale_when_nothing_changed(make_user):
    user_id = await make_user()
    await _seed(user_id)
    await _start_rebuild(user_id)
    assert await _stale(user_id) is False


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "item", ["concept", "edge", "contradiction", "revision", "pin", "embedding"]
)
async def test_stale_after_new_item(make_user, item):
    user_id = await make_user()
    concept, claim = await _seed(user_id)
    _, other_claim = await _seed(user_id, "Beta")
    async with session(user_id) as conn:
        spare = await ClaimRepository(conn).create(
            user_id=user_id,
            source_id=claim.source_id,
            observation_id=claim.observation_id,
            claim_text="Spare claim.",
            claim_type="fact",
            assertion_type="reality",
            confidence=0.9,
            extraction_method="test",
            model_name="fake",
            prompt_version="v1",
        )
        if item == "embedding":
            await conn.execute(
                text("DELETE FROM semantic_vectors WHERE claim_id = :id"),
                {"id": str(claim.id)},
            )
    await _start_rebuild(user_id)
    assert await _stale(user_id) is False

    if item == "concept":
        await _add_concept(user_id)
    else:
        async with session(user_id) as conn:
            if item == "edge":
                candidate = await ConceptCandidateRepository(conn).create(
                    user_id=user_id,
                    source_id=spare.source_id,
                    claim_id=spare.id,
                    candidate_name="Alpha",
                    concept_type="entity",
                    rationale=None,
                    confidence=0.9,
                    extraction_method="test",
                    model_name=None,
                    prompt_version=None,
                )
                await ClaimConceptEdgeRepository(conn).create(
                    user_id=user_id,
                    claim_id=spare.id,
                    concept_id=concept.id,
                    concept_candidate_id=candidate.id,
                    confidence=0.9,
                )
            elif item == "contradiction":
                await ContradictionRepository(conn).create(
                    user_id=user_id,
                    concept_id=concept.id,
                    claim_a_id=claim.id,
                    claim_b_id=other_claim.id,
                    similarity=0.9,
                    rationale="test",
                )
            elif item == "revision":
                await RevisionRepository(conn).create(
                    user_id=user_id,
                    concept_id=concept.id,
                    contradiction_id=None,
                    source="manual",
                    previous_description=None,
                    new_description="Updated.",
                    rationale=None,
                )
            elif item == "pin":
                await ImportanceSignalRepository(conn).create(
                    user_id=user_id, target_type="concept", target_id=concept.id
                )
            else:
                await SemanticVectorRepository(conn).create(
                    user_id=user_id,
                    claim_id=claim.id,
                    embedding=[0.1] * 1536,
                    model_name="fake",
                )

    assert await _stale(user_id) is True


@pytest.mark.asyncio
async def test_pin_on_other_target_type_is_ignored(make_user):
    user_id = await make_user()
    _, claim = await _seed(user_id)
    await _start_rebuild(user_id)
    async with session(user_id) as conn:
        await ImportanceSignalRepository(conn).create(
            user_id=user_id, target_type="claim", target_id=claim.id
        )
    assert await _stale(user_id) is False


@pytest.mark.asyncio
async def test_change_during_rebuild_counts(make_user):
    user_id = await make_user()
    await _seed(user_id)
    job = await _start_rebuild(user_id)
    await _add_concept(user_id)
    async with session(user_id) as conn:
        await JobRepository(conn).mark_completed(job.id)
    assert await _stale(user_id) is True


@pytest.mark.asyncio
async def test_failed_job_blocks_retry_until_change(make_user):
    user_id = await make_user()
    await _seed(user_id)
    job = await _start_rebuild(user_id)
    async with session(user_id) as conn:
        await JobRepository(conn).record_attempt(job.id, "boom")
    assert await _stale(user_id) is False

    await _add_concept(user_id)
    assert await _stale(user_id) is True


@pytest.mark.asyncio
async def test_unstarted_job_is_not_a_baseline(make_user):
    user_id = await make_user()
    await _seed(user_id)
    async with session(user_id) as conn:
        await JobRepository(conn).create(user_id, "project_planetarium")
    assert await _stale(user_id) is True
