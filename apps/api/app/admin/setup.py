from pathlib import Path
from urllib.parse import urlsplit

from fastapi import FastAPI
from sqladmin import Admin
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncEngine
from starlette.requests import Request
from starlette.responses import Response
from starlette.staticfiles import StaticFiles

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
    admin.admin.state.secret_key = settings.secret_key
    admin.admin.state.admin_username = settings.admin_username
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

    async def too_large(request: Request) -> Response:
        """RequestGuard sends requests here whose body it refused."""
        refused = await auth.authenticate(request)
        if isinstance(refused, Response):
            return refused
        came_from = urlsplit(request.headers.get("referer", ""))
        inside = came_from.netloc == request.url.netloc and came_from.path.startswith("/admin/")
        back = came_from.path if inside else str(request.url_for("admin:index"))
        return await admin.templates.TemplateResponse(
            request, "sqladmin/too_large.html", {"back": back}, status_code=413
        )

    here = Path(__file__).parent
    admin.admin.mount("/assets", StaticFiles(directory=here / "assets"), name="assets")
    admin.admin.add_route("/too-large", too_large, include_in_schema=False)

    async def failed_alerts() -> int:
        """Only those not answered yet, so the notice goes away once he has dealt with them."""
        async with app.state.sessions() as session:
            query = select(func.count(Enquiry.id)).where(
                Enquiry.status == "new", Enquiry.alert_status == "failed"
            )
            return await session.scalar(query) or 0

    auth.login_page = login_page
    admin.templates.env.globals["failed_alerts"] = failed_alerts
    admin.templates.env.globals["new_enquiries"] = new_enquiries
    for view in VIEWS:
        admin.add_view(view)
