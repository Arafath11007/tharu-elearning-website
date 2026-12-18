"""say whether stored prices are adjusted for splits"""

import sqlalchemy as sa
from alembic import op

revision = "0007"
down_revision = "0006"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "market_bars",
        sa.Column("adjustment", sa.Text(), server_default="splits", nullable=False),
    )
    op.create_check_constraint(
        op.f("ck_market_bars_adjustment"), "market_bars", "adjustment IN ('raw', 'splits')"
    )


def downgrade() -> None:
    op.drop_constraint(op.f("ck_market_bars_adjustment"), "market_bars", type_="check")
    op.drop_column("market_bars", "adjustment")
