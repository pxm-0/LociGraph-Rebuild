from __future__ import annotations

from uuid import UUID

from sqlalchemy import text

from kernel.db.base_repository import BaseRepository


class ModelChoiceRepository(BaseRepository):
    async def by_job(self) -> dict[str, str]:
        rows = await self.conn.execute(text("SELECT job, model FROM model_choices"))
        return {row.job: row.model for row in rows}

    async def save(self, user_id: str | UUID, job: str, model: str) -> None:
        await self.conn.execute(
            text(
                "INSERT INTO model_choices (user_id, job, model) "
                "VALUES (:user_id, :job, :model) "
                "ON CONFLICT (user_id, job) "
                "DO UPDATE SET model = EXCLUDED.model, updated_at = now()"
            ),
            {"user_id": str(user_id), "job": job, "model": model},
        )

    async def clear(self, job: str) -> None:
        await self.conn.execute(
            text("DELETE FROM model_choices WHERE job = :job"), {"job": job}
        )
