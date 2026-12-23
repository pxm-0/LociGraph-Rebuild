from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
from typing import Literal, get_args

from sqlalchemy.ext.asyncio import AsyncConnection

from kernel.db.model_choices import ModelChoiceRepository

ModelJob = Literal["extraction", "contradiction", "revision", "custodian"]
MODEL_JOBS: tuple[ModelJob, ...] = get_args(ModelJob)


@dataclass(frozen=True, slots=True)
class ModelOption:
    id: str
    name: str
    description: str


# Each supports structured outputs, function calling and streaming on the Responses API.
MODEL_OPTIONS = (
    ModelOption("gpt-6-luna", "GPT-6 Luna", "Lowest cost. Suits large imports."),
    ModelOption("gpt-6.1-terra", "GPT-6.1 Terra", "Fast, with clear and natural writing."),
    ModelOption("gpt-6.2-sol", "GPT-6.2 Sol", "Balances quality and cost."),
    ModelOption("gpt-6.3-astra", "GPT-6.3 Astra", "The most capable, and the most expensive."),
)
_OPTION_IDS = frozenset(option.id for option in MODEL_OPTIONS)


def usable_choice(choices: Mapping[str, str], job: ModelJob) -> str | None:
    """The saved model for `job`, unless it has since left the list."""
    choice = choices.get(job)
    return choice if choice in _OPTION_IDS else None


async def model_for(conn: AsyncConnection, job: ModelJob, default: str) -> str:
    return usable_choice(await ModelChoiceRepository(conn).by_job(), job) or default
