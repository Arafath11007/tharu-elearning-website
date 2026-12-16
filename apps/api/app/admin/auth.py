import hashlib
import hmac
import logging
from collections.abc import Awaitable, Callable

from sqladmin.authentication import AuthenticationBackend
from starlette.requests import Request
from starlette.responses import Response

from app.config import Settings
from app.rate_limit import RateLimiter, client_key

logger = logging.getLogger("edufex")

SESSION_SECONDS = 8 * 60 * 60
LOGIN_ATTEMPTS = 5
LOGIN_WINDOW_SECONDS = 15 * 60


class AdminAuth(AuthenticationBackend):
    """One account, from the environment."""

    def __init__(self, settings: Settings) -> None:
        secret = settings.secret_key.get_secret_value()
        super().__init__(
            secret_key=secret,
            session_cookie="edufex_admin",
            max_age=SESSION_SECONDS,
            path="/admin",
            same_site="strict",
            https_only=settings.is_production,
        )
        self._username = settings.admin_username
        self._password = settings.admin_password.get_secret_value()
        # Kept in the session, so changing the password signs everyone out.
        account = f"{self._username}\n{self._password}".encode()
        self._token = hmac.new(secret.encode(), account, hashlib.sha256).hexdigest()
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
        request.session["token"] = self._token
        return True

    async def logout(self, request: Request) -> bool:
        request.session.clear()
        return False  # SQLAdmin then shows the login page

    async def authenticate(self, request: Request) -> bool:
        token = request.session.get("token", "")
        return hmac.compare_digest(str(token), self._token)
