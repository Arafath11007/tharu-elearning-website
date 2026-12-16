"""add enquiry alerts"""

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("site_settings", sa.Column("alert_email", sa.Text(), nullable=True))
    # Enquiries that arrived before alerts existed stay "off".
    op.add_column(
        "enquiries", sa.Column("alert_status", sa.Text(), server_default="off", nullable=False)
    )
    op.create_check_constraint(
        op.f("ck_enquiries_alert_status"),
        "enquiries",
        "alert_status IN ('off', 'pending', 'sent', 'failed')",
    )


def downgrade() -> None:
    op.drop_constraint(op.f("ck_enquiries_alert_status"), "enquiries", type_="check")
    op.drop_column("enquiries", "alert_status")
    op.drop_column("site_settings", "alert_email")
