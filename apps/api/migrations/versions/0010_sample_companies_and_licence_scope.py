"""sample companies, licence expiry, markets and confirmation, attribution per bar"""

import sqlalchemy as sa
from alembic import op

revision = "0010"
down_revision = "0009"
branch_labels = None
depends_on = None

OLD_RULE = (
    "data_mode = 'sample' OR (licence_confirmed AND provider_name IS NOT NULL "
    "AND attribution IS NOT NULL AND licence_reference IS NOT NULL)"
)
NEW_RULE = (
    "data_mode = 'sample' OR (licence_confirmed AND provider_name IS NOT NULL "
    "AND attribution IS NOT NULL AND licence_reference IS NOT NULL "
    "AND licence_expires_on IS NOT NULL AND (licence_india OR licence_us) "
    "AND licence_confirmed_by IS NOT NULL AND licence_confirmed_at IS NOT NULL)"
)
SETTINGS_RULE = "ck_market_data_settings_real_needs_licence"


def upgrade() -> None:
    op.add_column(
        "market_companies",
        sa.Column("is_sample", sa.Boolean(), server_default="false", nullable=False),
    )
    op.create_check_constraint(
        op.f("ck_market_companies_sample_symbol"),
        "market_companies",
        "is_sample = (symbol LIKE 'SAMPLE:%') AND (NOT is_sample OR isin IS NULL)",
    )
    # Invented prices no longer go with real company names (trading-expert review, D).
    op.execute("DELETE FROM market_bars WHERE kind = 'sample'")
    op.add_column("market_bars", sa.Column("attribution", sa.Text(), nullable=True))

    op.add_column("market_data_settings", sa.Column("licence_expires_on", sa.Date()))
    for name in ("licence_india", "licence_us"):
        op.add_column(
            "market_data_settings",
            sa.Column(name, sa.Boolean(), server_default="false", nullable=False),
        )
    op.add_column("market_data_settings", sa.Column("licence_confirmed_by", sa.Text()))
    op.add_column(
        "market_data_settings",
        sa.Column("licence_confirmed_at", sa.DateTime(timezone=True)),
    )
    # A real mode confirmed under the old, shorter list goes back to sample until the
    # new details are filled in.
    op.execute(
        "UPDATE market_data_settings SET data_mode = 'sample', licence_confirmed = false "
        "WHERE data_mode = 'real'"
    )
    op.drop_constraint(op.f(SETTINGS_RULE), "market_data_settings", type_="check")
    op.create_check_constraint(op.f(SETTINGS_RULE), "market_data_settings", NEW_RULE)


def downgrade() -> None:
    op.drop_constraint(op.f(SETTINGS_RULE), "market_data_settings", type_="check")
    op.create_check_constraint(op.f(SETTINGS_RULE), "market_data_settings", OLD_RULE)
    for name in (
        "licence_confirmed_at",
        "licence_confirmed_by",
        "licence_us",
        "licence_india",
        "licence_expires_on",
    ):
        op.drop_column("market_data_settings", name)
    op.drop_column("market_bars", "attribution")
    op.execute("DELETE FROM market_bars WHERE symbol LIKE 'SAMPLE:%' AND kind = 'sample'")
    op.execute("DELETE FROM market_companies WHERE is_sample")
    op.drop_constraint(op.f("ck_market_companies_sample_symbol"), "market_companies", type_="check")
    op.drop_column("market_companies", "is_sample")
