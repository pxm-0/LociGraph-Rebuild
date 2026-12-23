from __future__ import annotations

import logging
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Query
from openai import AuthenticationError

from backend.app.api.concepts import serialize_claim
from backend.app.auth.dependencies import get_current_user
from kernel.ai.embeddings import EmbeddingSettings, get_embedder
from kernel.db.semantic_vectors import SemanticVectorRepository
from kernel.db.session import session

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/search")
async def search_claims(
    q: Annotated[str, Query(min_length=1, max_length=1000)],
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    user_id: str = Depends(get_current_user),
) -> list[dict[str, Any]]:
    settings = EmbeddingSettings.from_env()
    try:
        embedder = get_embedder(settings)
    except ValueError as exc:
        raise HTTPException(
            status_code=409, detail=f"Search by meaning is not set up on the server: {exc}."
        ) from exc
    try:
        [query_embedding] = await embedder.embed([q])
    except AuthenticationError as exc:
        # The provider's own message quotes part of the key, so it goes nowhere.
        logger.error("OpenAI refused the configured API key during a search")
        raise HTTPException(
            status_code=409,
            detail="OpenAI refused the server's API key. Replace OPENAI_API_KEY on the server.",
        ) from exc
    async with session(user_id) as conn:
        results = await SemanticVectorRepository(conn).search_similar(query_embedding, limit=limit)
    return [{**serialize_claim(r.claim), "similarity": r.similarity} for r in results]
