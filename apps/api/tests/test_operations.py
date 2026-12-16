"""Seed, migrations, schema export, settings and the proxy rule."""

import asyncio
from ipaddress import ip_network
from pathlib import Path
from typing import Any

import pytest
from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from httpx import ASGITransport, AsyncClient
from pydantic import SecretStr, ValidationError
from sqlalchemy import Connection, make_url, select, text
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from starlette.types import Receive, Scope, Send

from app.config import Settings
from app.main import create_app
from app.middleware import TrustedProxies
from app.models import CONTENT_TABLES, Base, Course, Faq, Lesson, Module, Profile
from app.openapi import PATH, schema_text
from app.seed.run import seed
from tests.conftest import DATABASE_URL, alembic_config, recreate_database


async def row_counts(session: AsyncSession) -> dict[str, int]:
    return {
        table: await session.scalar(text(f"SELECT count(*) FROM {table}")) or 0
        for table in Base.metadata.tables
    }


async def test_seed_twice_changes_nothing(seeded: AsyncSession, settings: Settings) -> None:
    before = await row_counts(seeded)
    assert before["courses"] == 4
    assert before["modules"] == 18
    assert before["testimonials"] == before["enquiries"] == 0

    await seeded.execute(
        text("UPDATE courses SET title = 'Edited' WHERE slug = 'market-foundations'")
    )
    await seeded.execute(text("UPDATE profiles SET years_trading = 13"))
    await seeded.commit()
    seeded.expire_all()
    await seed(seeded, settings.media_dir)
    assert await row_counts(seeded) == before
    seeded.expire_all()
    assert (
        await seeded.scalar(select(Course.title).filter_by(slug="market-foundations")) == "Edited"
    )
    assert await seeded.scalar(select(Profile.years_trading)) == 13


async def test_start_up_seed_does_not_restore_deleted_content(
    seeded: AsyncSession, settings: Settings
) -> None:
    await seeded.execute(text("DELETE FROM faqs"))
    await seeded.commit()
    seeded.expunge_all()
    await seed(seeded, settings.media_dir, only_if_empty=True)
    assert (await seeded.scalars(select(Faq))).all() == []


async def test_seed_copy_follows_the_rules(seeded: AsyncSession) -> None:
    weeks = (await seeded.scalars(select(Module))).all()
    lessons = (await seeded.scalars(select(Lesson))).all()
    for week in weeks:
        count = sum(lesson.module_id == week.id for lesson in lessons)
        assert 3 <= count <= 6, week.slug
    for lesson in lessons:
        if lesson.kind == "video":
            assert 6 <= lesson.duration_minutes <= 25, lesson.title

    profile = (await seeded.scalars(select(Profile))).one()
    for value in (profile.story, profile.short_bio, profile.headline):
        assert "12" not in value and "twelve" not in value.lower()
    for table in ("milestones", "credentials", "schedule_blocks"):
        query = text(f"SELECT bool_and(is_placeholder) FROM {table}")
        assert await seeded.scalar(query) is True


async def test_updated_at_follows_sql_edits(seeded: AsyncSession) -> None:
    for table in CONTENT_TABLES:
        if table == "testimonials":
            continue
        await seeded.execute(text(f"UPDATE {table} SET updated_at = '2000-01-01'"))
        assert not await seeded.scalar(
            text(f"SELECT count(*) FROM {table} WHERE updated_at < '2001-01-01'")
        ), table


def test_migrations_go_down_and_up_on_an_empty_database() -> None:
    url = make_url(DATABASE_URL).set(database="edufex_migrations_test")
    address = url.render_as_string(hide_password=False)
    config = alembic_config(address)

    async def inspect(read: Any) -> Any:
        engine = create_async_engine(address)
        async with engine.connect() as connection:
            result = await connection.run_sync(read)
        await engine.dispose()
        return result

    def objects(connection: Connection) -> list[str]:
        query = """
            SELECT relname FROM pg_class c JOIN pg_namespace n ON n.oid = relnamespace
            WHERE nspname = 'public' AND relkind IN ('r', 'S') AND relname <> 'alembic_version'
            UNION ALL SELECT proname FROM pg_proc JOIN pg_namespace n ON n.oid = pronamespace
            WHERE nspname = 'public'
        """
        return list(connection.scalars(text(query)))

    def drift(connection: Connection) -> list[Any]:
        return list(compare_metadata(MigrationContext.configure(connection), Base.metadata))

    asyncio.run(recreate_database(address))
    command.upgrade(config, "head")
    assert asyncio.run(inspect(drift)) == []
    command.downgrade(config, "base")
    assert asyncio.run(inspect(objects)) == []
    command.upgrade(config, "head")
    assert "courses" in asyncio.run(inspect(objects))


def test_exported_schema_is_current() -> None:
    assert Path(PATH).read_text(encoding="utf-8") == schema_text(), (
        "Run: uv run python -m app.openapi"
    )


PRODUCTION: dict[str, Any] = {
    "environment": "production",
    "database_url": "postgresql+asyncpg://edufex:strong@db/edufex",
    "secret_key": "k" * 32,
    "admin_username": "teacher",
    "admin_password": "p" * 12,
    "cors_origins": "https://edufex.example",
    "revalidate_secret": "r" * 32,
    "admin_url": "https://api.edufex.example/admin",
}


def test_production_accepts_real_secrets() -> None:
    assert Settings(**PRODUCTION).is_production


@pytest.mark.parametrize(
    "change",
    [
        {"secret_key": "dev-only-secret-key-that-is-long-enough"},
        {"secret_key": "short"},
        {"admin_password": "dev-only-admin"},
        {"revalidate_secret": "dev-only-revalidate"},
        {"database_url": "postgresql+asyncpg://edufex:dev-only-database@db/edufex"},
        {"cors_origins": "*"},
    ],
)
def test_production_refuses_development_values(change: dict[str, str]) -> None:
    with pytest.raises(ValidationError) as caught:
        Settings(**PRODUCTION | change)
    assert "dev-only" not in str(caught.value)


@pytest.mark.parametrize(
    ("trusted", "forwarded", "expected"),
    [
        ([], "203.0.113.9", "10.0.0.2"),
        (["10.0.0.0/8"], "203.0.113.9", "203.0.113.9"),
        (["10.0.0.0/8"], "1.1.1.1, 203.0.113.9, 10.0.0.7", "203.0.113.9"),
        (["10.0.0.0/8"], "nonsense", "10.0.0.2"),
        (["192.168.0.0/16"], "203.0.113.9", "10.0.0.2"),
    ],
)
async def test_forwarded_address_needs_a_trusted_proxy(
    trusted: list[str], forwarded: str, expected: str
) -> None:
    seen = ""

    async def inner(scope: Scope, receive: Receive, send: Send) -> None:
        nonlocal seen
        seen = scope["client"][0]

    async def unused(*args: Any) -> Any: ...

    scope = {
        "type": "http",
        "client": ("10.0.0.2", 1),
        "headers": [(b"x-forwarded-for", forwarded.encode())],
    }
    await TrustedProxies(inner, [ip_network(n) for n in trusted])(scope, unused, unused)
    assert seen == expected


@pytest.mark.parametrize(
    "change",
    [{"port": 1}, {"password": "wrong"}, {"database": "no_such_database"}],
    ids=["nothing listens", "wrong password", "no such database"],
)
async def test_health_is_503_when_the_database_does_not_answer(
    settings: Settings, change: dict[str, Any]
) -> None:
    url = make_url(DATABASE_URL).set(**change).render_as_string(hide_password=False)
    app = create_app(settings.model_copy(update={"database_url": SecretStr(url)}))
    async with AsyncClient(transport=ASGITransport(app), base_url="http://testserver") as client:
        response = await client.get("/health")
    assert (response.status_code, response.json()) == (503, {"status": "unavailable"})
