import logging
import time
import traceback
from ipaddress import IPv4Network, IPv6Network, ip_address
from urllib.parse import urlsplit

from starlette.datastructures import Headers, MutableHeaders
from starlette.responses import HTMLResponse, PlainTextResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.errors import internal_error, validation_error

logger = logging.getLogger("edufex")

MAX_JSON_BODY = 64 * 1024
MAX_ADMIN_BODY = 6 * 1024 * 1024  # a 5 MB file plus the other fields
MAX_DISCARD = 100 * 1024 * 1024
# SQLAdmin's scripts and ours are all files, so no inline script ever runs here.
ADMIN_CSP = "; ".join(
    [
        "default-src 'none'",
        "script-src 'self'",
        "style-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "form-action 'self'",
        "base-uri 'none'",
        "frame-ancestors 'none'",
    ]
)
TOO_LARGE_PATH = "/admin/too-large"
SAFE_METHODS = ("GET", "HEAD", "OPTIONS")


def is_admin(scope: Scope) -> bool:
    path: str = scope["path"]
    return path == "/admin" or path.startswith("/admin/")


class RequestLog:
    """Logs each request and answers unexpected errors.

    Query strings (the admin search can hold a name or email), addresses and
    exception messages (they can quote a database row) are left out on purpose.
    """

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        started = time.perf_counter()
        status = 0

        async def record_status(message: Message) -> None:
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
            await send(message)

        try:
            await self.app(scope, receive, record_status)
        except Exception as error:
            frames = "".join(traceback.format_tb(error.__traceback__))
            # PostgreSQL's code, such as 23514, says what went wrong without the row.
            code = getattr(getattr(error, "orig", None), "sqlstate", None) or ""
            logger.error("Unexpected %s %s\n%s", type(error).__name__, code, frames)
            if not status:
                response = (
                    HTMLResponse("<h1>Something went wrong</h1><p>Go back and try again.</p>", 500)
                    if is_admin(scope)
                    else internal_error()
                )
                await response(scope, receive, record_status)
        finally:
            elapsed = (time.perf_counter() - started) * 1000
            # The container asks for /health every few seconds.
            level = logging.DEBUG if scope["path"] == "/health" and status == 200 else logging.INFO
            logger.log(level, "%s %s %s %.0fms", scope["method"], scope["path"], status, elapsed)


class TrustedProxies:
    """Reads X-Forwarded-For and -Proto, but only from the proxies we were told about."""

    def __init__(self, app: ASGIApp, networks: list[IPv4Network | IPv6Network]) -> None:
        self.app = app
        self.networks = networks

    def _trusted(self, host: str) -> bool:
        try:
            address = ip_address(host)
        except ValueError:
            return False
        return any(address in network for network in self.networks)

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        client = scope.get("client")
        if scope["type"] == "http" and client and self._trusted(client[0]):
            headers = Headers(scope=scope)
            forwarded = [p.strip() for p in headers.get("x-forwarded-for", "").split(",")]
            # From the right, the first address that is not ours is the visitor.
            for host in reversed(forwarded):
                try:
                    ip_address(host)
                except ValueError:
                    break
                scope["client"] = (host, 0)
                if not self._trusted(host):
                    break
            if headers.get("x-forwarded-proto") in ("http", "https"):
                scope["scheme"] = headers["x-forwarded-proto"]
        await self.app(scope, receive, send)


class RequestGuard:
    """Limits body size everywhere and protects the admin from cross-site requests."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        headers = Headers(scope=scope)
        admin = is_admin(scope)

        async def add_headers(message: Message) -> None:
            if message["type"] == "http.response.start":
                response_headers = MutableHeaders(scope=message)
                response_headers["X-Content-Type-Options"] = "nosniff"
                if admin:
                    response_headers["X-Frame-Options"] = "DENY"
                    response_headers["Content-Security-Policy"] = ADMIN_CSP
                    response_headers["Referrer-Policy"] = "same-origin"
                    if not scope["path"].startswith("/admin/statics/"):
                        response_headers["Cache-Control"] = "no-store"
            await send(message)

        if scope["method"] not in SAFE_METHODS:
            limit = MAX_ADMIN_BODY if admin else MAX_JSON_BODY
            length = headers.get("content-length", "")
            no_body = scope["method"] == "DELETE" and "transfer-encoding" not in headers
            if not no_body and (not length.isdigit() or int(length) > limit):
                if not admin:
                    await validation_error(["body"])(scope, receive, send)
                    return
                if same_origin(headers):
                    # A browser shows the answer only once it has sent everything.
                    await discard_body(receive)
                    # The admin itself explains, see admin/setup.py.
                    raw_path = TOO_LARGE_PATH.encode()
                    scope = {**scope, "method": "GET", "path": TOO_LARGE_PATH, "raw_path": raw_path}
                    await self.app(scope, receive, add_headers)
                    return
            if admin and not same_origin(headers):
                refused = PlainTextResponse("This request did not come from the admin.", 403)
                await refused(scope, receive, add_headers)
                return

        await self.app(scope, receive, add_headers)


async def discard_body(receive: Receive) -> None:
    size = 0
    while size < MAX_DISCARD:
        message = await receive()
        size += len(message.get("body", b""))
        if not message.get("more_body"):
            return


def same_origin(headers: Headers) -> bool:
    """CSRF check. Browsers set these headers themselves; a page cannot change them."""
    fetch_site = headers.get("sec-fetch-site")
    if fetch_site is not None:
        return fetch_site == "same-origin"
    origin = headers.get("origin")
    return origin is not None and urlsplit(origin).netloc == headers.get("host")
