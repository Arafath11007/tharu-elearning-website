"""market companies, market data settings, and sample or real bars"""

import sqlalchemy as sa
from alembic import op

revision = "0008"
down_revision = "0007"
branch_labels = None
depends_on = None


def timestamps() -> list[sa.Column[object]]:
    return [
        sa.Column(name, sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False)
        for name in ("created_at", "updated_at")
    ]


def upgrade() -> None:
    op.create_table(
        "market_companies",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), nullable=False),
        sa.Column("market", sa.Text(), nullable=False),
        sa.Column("symbol", sa.Text(), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("isin", sa.Text(), nullable=True),
        sa.Column("exchange_label", sa.Text(), nullable=False),
        sa.Column("sort_order", sa.Integer(), server_default="0", nullable=False),
        sa.Column("active", sa.Boolean(), server_default="true", nullable=False),
        *timestamps(),
        sa.CheckConstraint("market IN ('india', 'us')", name=op.f("ck_market_companies_market")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_market_companies")),
        sa.UniqueConstraint("market", "symbol", name=op.f("uq_market_companies_market_symbol")),
    )
    op.create_table(
        "market_data_settings",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), nullable=False),
        sa.Column("data_mode", sa.Text(), server_default="sample", nullable=False),
        sa.Column("provider_name", sa.Text(), nullable=True),
        sa.Column("attribution", sa.Text(), nullable=True),
        sa.Column("licence_reference", sa.Text(), nullable=True),
        sa.Column("licence_confirmed", sa.Boolean(), server_default="false", nullable=False),
        sa.Column("provider_kind", sa.Text(), server_default="file_upload", nullable=False),
        sa.Column("api_key", sa.Text(), nullable=True),
        sa.Column("last_fetch_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_fetch_result", sa.Text(), nullable=True),
        *timestamps(),
        sa.CheckConstraint(
            "data_mode IN ('sample', 'real')", name=op.f("ck_market_data_settings_data_mode")
        ),
        sa.CheckConstraint(
            "provider_kind IN ('file_upload', 'twelve_data', 'massive')",
            name=op.f("ck_market_data_settings_provider_kind"),
        ),
        sa.CheckConstraint(
            "data_mode = 'sample' OR (licence_confirmed AND provider_name IS NOT NULL "
            "AND attribution IS NOT NULL AND licence_reference IS NOT NULL)",
            name=op.f("ck_market_data_settings_real_needs_licence"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_market_data_settings")),
    )
    for table in ("market_companies", "market_data_settings"):
        op.execute(
            f"CREATE TRIGGER set_updated_at BEFORE UPDATE ON {table} "
            "FOR EACH ROW EXECUTE FUNCTION set_updated_at()"
        )

    # Bars stored so far came from a file by hand: real.
    op.add_column(
        "market_bars", sa.Column("kind", sa.Text(), server_default="real", nullable=False)
    )
    op.create_check_constraint(
        op.f("ck_market_bars_kind"), "market_bars", "kind IN ('sample', 'real')"
    )
    op.drop_constraint(op.f("uq_market_bars_market_symbol_date"), "market_bars", type_="unique")
    op.create_unique_constraint(
        op.f("uq_market_bars_market_symbol_kind_date"),
        "market_bars",
        ["market", "symbol", "kind", "date"],
    )


def downgrade() -> None:
    # Sample bars did not exist before; dropping them keeps the old unique key valid.
    op.execute("DELETE FROM market_bars WHERE kind = 'sample'")
    op.drop_constraint(
        op.f("uq_market_bars_market_symbol_kind_date"), "market_bars", type_="unique"
    )
    op.create_unique_constraint(
        op.f("uq_market_bars_market_symbol_date"), "market_bars", ["market", "symbol", "date"]
    )
    op.drop_constraint(op.f("ck_market_bars_kind"), "market_bars", type_="check")
    op.drop_column("market_bars", "kind")
    op.drop_table("market_data_settings")
    op.drop_table("market_companies")
