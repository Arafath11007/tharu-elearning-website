"""choose the market chart source: off, TradingView or our own"""

import sqlalchemy as sa
from alembic import op

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "profiles",
        sa.Column("market_chart_source", sa.Text(), server_default="off", nullable=False),
    )
    op.create_check_constraint(
        op.f("ck_profiles_market_chart_source"),
        "profiles",
        "market_chart_source IN ('off', 'tradingview', 'own')",
    )
    op.execute("UPDATE profiles SET market_chart_source = 'tradingview' WHERE market_chart_enabled")
    op.drop_column("profiles", "market_chart_enabled")


def downgrade() -> None:
    op.add_column(
        "profiles",
        sa.Column("market_chart_enabled", sa.Boolean(), server_default="false", nullable=False),
    )
    # The old switch only knew TradingView, so our own chart goes back to off.
    op.execute(
        "UPDATE profiles SET market_chart_enabled = true WHERE market_chart_source = 'tradingview'"
    )
    op.drop_constraint(op.f("ck_profiles_market_chart_source"), "profiles", type_="check")
    op.drop_column("profiles", "market_chart_source")
