from __future__ import annotations

from dataclasses import asdict
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from backend.app.auth.dependencies import get_current_user
from kernel.ai.claim_extraction import ClaimExtractionSettings
from kernel.ai.contradiction_detection import ContradictionSettings
from kernel.ai.custodian import CustodianSettings
from kernel.ai.model_choice import MODEL_JOBS, MODEL_OPTIONS, ModelJob, usable_choice
from kernel.ai.revision_synthesis import RevisionSynthesisSettings
from kernel.db.model_choices import ModelChoiceRepository
from kernel.db.session import session

router = APIRouter()


class ModelChoiceBody(BaseModel):
    # None returns the job to the server's default.
    model: str | None


def _server_defaults() -> dict[ModelJob, str]:
    return {
        "extraction": ClaimExtractionSettings.from_env().openai_extraction_model,
        "contradiction": ContradictionSettings.from_env().openai_contradiction_model,
        "revision": RevisionSynthesisSettings.from_env().openai_revision_model,
        "custodian": CustodianSettings.from_env().openai_custodian_model,
    }


@router.get("/settings/models")
async def get_model_settings(user_id: str = Depends(get_current_user)) -> dict[str, Any]:
    async with session(user_id) as conn:
        choices = await ModelChoiceRepository(conn).by_job()
    defaults = _server_defaults()
    return {
        "options": [asdict(option) for option in MODEL_OPTIONS],
        "jobs": [
            {"job": job, "default_model": defaults[job], "model": usable_choice(choices, job)}
            for job in MODEL_JOBS
        ],
    }


@router.put("/settings/models/{job}")
async def set_model(
    job: ModelJob, body: ModelChoiceBody, user_id: str = Depends(get_current_user)
) -> dict[str, Any]:
    if body.model is not None and body.model not in {option.id for option in MODEL_OPTIONS}:
        raise HTTPException(status_code=422, detail="that model is not available")
    async with session(user_id) as conn:
        repo = ModelChoiceRepository(conn)
        if body.model is None:
            await repo.clear(job)
        else:
            await repo.save(user_id, job, body.model)
    return {"job": job, "default_model": _server_defaults()[job], "model": body.model}
