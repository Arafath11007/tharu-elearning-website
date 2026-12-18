"""add the site announcement"""

import sqlalchemy as sa
from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    for name in ("announcement_text", "announcement_link_label", "announcement_link_path"):
        op.add_column("profiles", sa.Column(name, sa.Text(), nullable=True))
    op.create_check_constraint(
        op.f("ck_profiles_announcement_link"),
        "profiles",
        "(announcement_link_label IS NULL) = (announcement_link_path IS NULL)",
    )


def downgrade() -> None:
    op.drop_constraint(op.f("ck_profiles_announcement_link"), "profiles", type_="check")
    for name in ("announcement_link_path", "announcement_link_label", "announcement_text"):
        op.drop_column("profiles", name)
