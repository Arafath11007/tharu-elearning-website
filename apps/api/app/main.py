import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.routing import APIRoute
from fastapi.staticfiles import StaticFiles
from sqlalchemy.ext.asyncio import async_sessionmaker

from app.admin.setup import mount_admin
from app.alerts import Alerts
from app.config import Settings, get_settings
from app.db import make_engine
from app.errors import add_error_handlers
from app.middleware import RequestGuard, RequestLog, TrustedProxies
from app.rate_limit import RateLimiter
from app.revalidate import Revalidator
from app.routers import health_router, router


def operation_id(route: APIRoute) -> str:
    return route.name


def make_api(**options: Any) -> FastAPI:
    """The JSON contract on its own, which is all the OpenAPI export needs."""
    app = FastAPI(
        title="EduFex API",
        version="1.0.0",
        generate_unique_id_function=operation_id,
        redoc_url=None,
        **options,
    )
    add_error_handlers(app)
    app.include_router(router)
    app.include_router(health_router)
    return app


def set_up_logging() -> None:
    logging.basicConfig(format="%(asctime)s %(levelname)s %(name)s %(message)s")
    logging.getLogger("edufex").setLevel(logging.INFO)
    # Its lines hold query strings and addresses. RequestLog replaces it.
    logging.getLogger("uvicorn.access").disabled = True


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    set_up_logging()
    engine = make_engine(settings.database_url.get_secret_value())
    sessions = async_sessionmaker(engine, expire_on_commit=False)
    revalidator = Revalidator(settings)
    alerts = Alerts(settings, sessions)

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        await alerts.resume()
        yield
        await alerts.stop()
        await revalidator.drain()
        await engine.dispose()

    app = make_api(
        lifespan=lifespan,
        docs_url=None if settings.is_production else "/docs",
        openapi_url=None if settings.is_production else "/openapi.json",
    )
    app.state.sessions = sessions
    app.state.alerts = alerts
    app.state.revalidator = revalidator
    app.state.enquiry_limiter = RateLimiter(settings.enquiry_rate_limit, window_seconds=600)

    settings.media_dir.mkdir(parents=True, exist_ok=True)
    app.mount("/media", StaticFiles(directory=settings.media_dir), name="media")
    mount_admin(app, engine, settings, revalidator, alerts)

    # The last one added runs first.
    app.add_middleware(RequestGuard)
    app.add_middleware(RequestLog)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
        expose_headers=["Retry-After"],
    )
    app.add_middleware(TrustedProxies, networks=settings.proxy_networks)
    return app
