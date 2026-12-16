import hmac
import logging
import re
import secrets
import time
from collections.abc import Awaitable, Callable

from sqladmin.authentication import AuthenticationBackend
from starlette.requests import Request
from starlette.responses import RedirectResponse, Response

from app.config import Settings
from app.rate_limit import RateLimiter, client_key

logger = logging.getLogger("edufex")

SESSION_SECONDS = 8 * 60 * 60
LOGIN_ATTEMPTS = 5
LOGIN_WINDOW_SECONDS = 15 * 60


# Pages of this admin only. Without dots, colons or backslashes in the path, nothing here can
# lead to another site. The sign-in and sign-out pages would go round in circles.
ADMIN_PAGE = re.compile(r"/admin/(?!login|logout|too-large)[A-Za-z0-9/_-]*(\?[!-\[\]-~]*)?")


class AdminAuth(AuthenticationBackend):
    """One account, from the environment.

    Open sessions are kept in memory. Logging out ends the session here, not only in the
    browser, and a restart of the API signs everyone out, for example after a new password.
    """

    def __init__(self, settings: Settings) -> None:
        super().__init__(
            secret_key=settings.secret_key.get_secret_value(),
            session_cookie="edufex_admin",
            max_age=SESSION_SECONDS,
            path="/admin",
            same_site="strict",
            https_only=settings.is_production,
        )
        self._username = settings.admin_username
        self._password = settings.admin_password.get_secret_value()
        self._last_used: dict[str, float] = {}
        self.limiter = RateLimiter(LOGIN_ATTEMPTS, LOGIN_WINDOW_SECONDS)
        self.login_page: Callable[[Request, str, int], Awaitable[Response]]

    async def login(self, request: Request) -> Response | bool:
        key = client_key(request.client.host if request.client else None)
        wait = self.limiter.hit(key)
        if wait is not None:
            logger.warning("Admin login blocked: too many attempts")
            minutes = -(-wait // 60)
            response = await self.login_page(
                request, f"Too many attempts. Try again in {minutes} minutes.", 429
            )
            response.headers["Retry-After"] = str(wait)
            return response

        form = await request.form()
        username_ok = hmac.compare_digest(
            str(form.get("username", "")).encode(), self._username.encode()
        )
        password_ok = hmac.compare_digest(
            str(form.get("password", "")).encode(), self._password.encode()
        )
        if not (username_ok and password_ok):
            logger.warning("Admin login failed")
            return await self.login_page(request, "The name or password is not right.", 400)
        self.limiter.clear(key)
        self._forget_idle()
        self._last_used.pop(request.session.get("id", ""), None)
        request.session["id"] = session_id = secrets.token_urlsafe(32)
        self._last_used[session_id] = time.monotonic()
        wanted = request.query_params.get("next", "")
        if ADMIN_PAGE.fullmatch(wanted):
            return RedirectResponse(wanted, 302)
        return True

    async def logout(self, request: Request) -> bool:
        self._last_used.pop(request.session.get("id", ""), None)
        request.session.clear()
        return False  # SQLAdmin then shows the login page

    async def authenticate(self, request: Request) -> Response | bool:
        self._forget_idle()
        session_id = request.session.get("id", "")
        if session_id not in self._last_used:
            return self._to_login(request)
        self._last_used[session_id] = time.monotonic()
        return True

    def _to_login(self, request: Request) -> Response:
        """Remembers the page that was asked for, such as the enquiry in an alert."""
        login = request.url_for("admin:login")
        wanted = request.url.path
        if request.url.query:
            wanted = f"{wanted}?{request.url.query}"
        if request.method == "GET" and wanted != "/admin/" and ADMIN_PAGE.fullmatch(wanted):
            login = login.include_query_params(next=wanted)
        return RedirectResponse(login, 302)

    def _forget_idle(self) -> None:
        oldest = time.monotonic() - SESSION_SECONDS
        for session_id in [key for key, used in self._last_used.items() if used < oldest]:
            del self._last_used[session_id]
