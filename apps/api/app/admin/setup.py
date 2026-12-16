from pathlib import Path

from fastapi import FastAPI
from sqladmin import Admin
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncEngine
from starlette.requests import Request
from starlette.responses import Response

from app.admin.auth import AdminAuth
from app.admin.views import VIEWS
from app.alerts import Alerts
from app.config import Settings
from app.models import Enquiry
from app.revalidate import Revalidator


def mount_admin(
    app: FastAPI,
    engine: AsyncEngine,
    settings: Settings,
    revalidator: Revalidator,
    alerts: Alerts,
) -> None:
    auth = AdminAuth(settings)
    admin = Admin(
        app,
        engine,
        title="EduFex admin",
        templates_dir=str(Path(__file__).parent / "templates"),
        authentication_backend=auth,
    )
    admin.admin.state.media_dir = settings.media_dir
    admin.admin.state.revalidator = revalidator
    admin.admin.state.alerts = alerts
    admin.admin.state.templates = admin.templates
    app.state.admin_auth = auth

    async def login_page(request: Request, error: str, status: int) -> Response:
        return await admin.templates.TemplateResponse(
            request, "sqladmin/login.html", {"error": error}, status_code=status
        )

    async def new_enquiries() -> int:
        async with app.state.sessions() as session:
            query = select(func.count(Enquiry.id)).where(Enquiry.status == "new")
            return await session.scalar(query) or 0

    auth.login_page = login_page
    admin.templates.env.globals["new_enquiries"] = new_enquiries
    for view in VIEWS:
        admin.add_view(view)
