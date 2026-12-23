"""model_choices — the AI model a user picked for each job

Revision ID: 0014
Revises: 0013
Create Date: 2026-12-24
"""

from alembic import op

revision = "0014"
down_revision = "0013"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE model_choices (
            user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            job TEXT NOT NULL,
            model TEXT NOT NULL,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            PRIMARY KEY (user_id, job)
        )
        """
    )
    op.execute("GRANT SELECT, INSERT, UPDATE, DELETE ON model_choices TO locigraph_app")
    op.execute("ALTER TABLE model_choices ENABLE ROW LEVEL SECURITY")
    op.execute("ALTER TABLE model_choices FORCE ROW LEVEL SECURITY")
    op.execute(
        "CREATE POLICY model_choices_user_isolation ON model_choices "
        "USING (user_id = current_setting('app.current_user_id')::uuid) "
        "WITH CHECK (user_id = current_setting('app.current_user_id')::uuid)"
    )


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS model_choices CASCADE")
