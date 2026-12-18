"""encrypt the market data provider's API key with SECRET_KEY"""

import os

import sqlalchemy as sa
from alembic import op

from app import key_box

revision = "0009"
down_revision = "0008"
branch_labels = None
depends_on = None


def stored_keys() -> list[tuple[int, str]]:
    query = sa.text("SELECT id, api_key FROM market_data_settings WHERE api_key IS NOT NULL")
    return [(row.id, row.api_key) for row in op.get_bind().execute(query)]


def save(row_id: int, value: str | None) -> None:
    op.get_bind().execute(
        sa.text("UPDATE market_data_settings SET api_key = :value WHERE id = :id"),
        {"value": value, "id": row_id},
    )


def secret() -> str:
    value = os.environ.get("SECRET_KEY", "")
    if not value:
        raise RuntimeError("SECRET_KEY must be set to migrate the saved API key")
    return value


def upgrade() -> None:
    rows = stored_keys()
    if not rows:
        return
    key = secret()
    for row_id, value in rows:
        if key_box.decrypt(value, key) is None:  # still plain
            save(row_id, key_box.encrypt(value, key))


def downgrade() -> None:
    rows = stored_keys()
    if not rows:
        return
    key = secret()
    for row_id, value in rows:
        # A key that cannot be read is dropped; the owner enters it again.
        save(row_id, key_box.decrypt(value, key))
