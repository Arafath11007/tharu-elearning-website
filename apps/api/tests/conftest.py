"""Runs against a real PostgreSQL. "docker compose up -d db" is enough.

The tests drop and recreate their own database, edufex_test.
"""

import asyncio
import os
from collections.abc import AsyncIterator, Iterator
from pathlib import Path

import asyncpg  # type: ignore[import-untyped]
import pytest
from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from pydantic import SecretStr
from sqlalchemy import make_url, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import Settings
from app.main import create_app
from app.models import Base
from app.seed.run import seed

API_DIR = Path(__file__).parent.parent
DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+asyncpg://edufex:dev-only-database@localhost:5432/edufex_test",
)
PASSWORD = "a-password-for-tests"
ORIGIN = "http://testserver"
WEB = "http://localhost:3000"


async def recreate_database(url: str) -> None:
    target = make_url(url)
    assert target.database and target.database.endswith("_test"), "Refusing to drop this database"
    connection = await asyncpg.connect(
        host=target.host,
        port=target.port,
        user=target.username,
        password=target.password,
        database="postgres",
    )
    await connection.execute(f'DROP DATABASE IF EXISTS "{target.database}" WITH (FORCE)')
    await connection.execute(f'CREATE DATABASE "{target.database}"')
    await connection.close()


def alembic_config(url: str) -> Config:
    config = Config(API_DIR / "alembic.ini")
    config.attributes["database_url"] = url
    return config


@pytest.fixture(scope="session")
def database() -> str:
    asyncio.run(recreate_database(DATABASE_URL))
    command.upgrade(alembic_config(DATABASE_URL), "head")
    return DATABASE_URL


@pytest.fixture(scope="session")
def settings(database: str, tmp_path_factory: pytest.TempPathFactory) -> Settings:
    return Settings(
        environment="development",
        database_url=SecretStr(database),
        secret_key=SecretStr("s" * 32),
        admin_username="teacher",
        admin_password=SecretStr(PASSWORD),
        cors_origins=[WEB],
        web_url="http://web.invalid",
        revalidate_secret=SecretStr("r" * 32),
        media_dir=tmp_path_factory.mktemp("media"),
    )


@pytest.fixture(scope="session")
def app(settings: Settings) -> FastAPI:
    return create_app(settings)


@pytest.fixture(autouse=True)
def fresh_limits(request: pytest.FixtureRequest) -> Iterator[None]:
    yield
    if "app" in request.fixturenames:
        state = request.getfixturevalue("app").state
        state.enquiry_limiter._hits.clear()
        state.admin_auth.limiter._hits.clear()


@pytest.fixture
async def session(app: FastAPI) -> AsyncIterator[AsyncSession]:
    """An empty database for each test."""
    tables = ", ".join(Base.metadata.tables)
    async with app.state.sessions() as session:
        await session.execute(text(f"TRUNCATE {tables} RESTART IDENTITY CASCADE"))
        await session.commit()
        yield session


@pytest.fixture
async def seeded(session: AsyncSession, settings: Settings) -> AsyncSession:
    await seed(session, settings.media_dir)
    return session


@pytest.fixture
async def client(app: FastAPI) -> AsyncIterator[AsyncClient]:
    async with AsyncClient(transport=ASGITransport(app), base_url=ORIGIN) as client:
        yield client


@pytest.fixture
async def admin(client: AsyncClient) -> AsyncClient:
    client.headers["Origin"] = ORIGIN
    response = await client.post("/admin/login", data={"username": "teacher", "password": PASSWORD})
    assert response.status_code == 302
    return client
