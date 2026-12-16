import logging
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app import repositories
from app.models import Course, Enquiry

URL = "/api/v1/enquiries"
GOOD = {"name": "  Asha Rao ", "email": "asha.rao@example.com", "consent": True}


async def stored(session: AsyncSession) -> int:
    return await session.scalar(select(func.count(Enquiry.id))) or 0


async def test_enquiry_is_stored_with_consent_time(
    client: AsyncClient, seeded: AsyncSession
) -> None:
    data = GOOD | {
        "phone": "+91 98765-43210",
        "course_slug": "market-foundations",
        "message": "Is this for me?",
        "website": "",
    }
    response = await client.post(URL, json=data)
    assert (response.status_code, response.json()) == (201, {"status": "received"})
    enquiry = (await seeded.scalars(select(Enquiry))).one()
    course_id = await seeded.scalar(select(Course.id).filter_by(slug="market-foundations"))
    assert (enquiry.name, enquiry.phone) == ("Asha Rao", "+919876543210")
    assert (enquiry.course_id, enquiry.status) == (course_id, "new")
    assert datetime.now(UTC) - enquiry.consented_at < timedelta(minutes=1)


async def test_empty_optional_fields_become_null(
    client: AsyncClient, session: AsyncSession
) -> None:
    data = GOOD | {"phone": "", "course_slug": "", "message": "  "}
    assert (await client.post(URL, json=data)).status_code == 201
    enquiry = (await session.scalars(select(Enquiry))).one()
    assert (enquiry.phone, enquiry.course_id, enquiry.message) == (None, None, None)


@pytest.mark.parametrize(
    ("change", "field"),
    [
        ({"name": " A "}, "name"),
        ({"name": "A" * 101}, "name"),
        ({"name": "A\nB"}, "name"),
        ({"name": None}, "name"),
        ({"email": "SECRET-not-an-email"}, "email"),
        ({"email": f"a@{'b' * 60}.{'c' * 60}.{'d' * 60}.{'e' * 60}.{'f' * 20}.com"}, "email"),
        ({"phone": "123456"}, "phone"),
        ({"phone": "1234567890123456"}, "phone"),
        ({"phone": "98765SECRET"}, "phone"),
        ({"phone": "९८७६५४३२१०"}, "phone"),
        ({"course_slug": "SECRET-course"}, "course_slug"),
        ({"message": "x" * 2001}, "message"),
        ({"message": "nul \x00 inside"}, "message"),
        ({"consent": False}, "consent"),
        ({"consent": "true"}, "consent"),
        ({"SECRET_extra": "x"}, "body"),
    ],
)
async def test_invalid_fields_are_named_and_never_echoed(
    client: AsyncClient, session: AsyncSession, change: dict[str, Any], field: str
) -> None:
    response = await client.post(URL, json=GOOD | change)
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert [item["field"] for item in error["fields"]] == [field]
    assert "SECRET" not in response.text
    assert await stored(session) == 0


@pytest.mark.parametrize("missing", ["name", "email", "consent"])
async def test_required_fields(client: AsyncClient, session: AsyncSession, missing: str) -> None:
    data = {key: value for key, value in GOOD.items() if key != missing}
    response = await client.post(URL, json=data)
    assert [item["field"] for item in response.json()["error"]["fields"]] == [missing]


async def test_draft_course_is_refused(client: AsyncClient, seeded: AsyncSession) -> None:
    await seeded.execute(text("UPDATE courses SET status = 'draft' WHERE slug LIKE 'market%'"))
    await seeded.commit()
    response = await client.post(URL, json=GOOD | {"course_slug": "market-foundations"})
    assert response.status_code == 422
    assert response.json()["error"]["fields"][0]["field"] == "course_slug"


@pytest.mark.parametrize("content", [b"{not json", b"[]", b'"text"', b"x" * 70_000])
async def test_unreadable_bodies_are_422(client: AsyncClient, content: bytes) -> None:
    headers = {"Content-Type": "application/json"}
    response = await client.post(URL, content=content, headers=headers)
    assert response.status_code == 422
    assert response.json()["error"]["fields"][0]["field"] == "body"


async def test_honeypot_looks_like_success_and_stores_nothing(
    client: AsyncClient, session: AsyncSession
) -> None:
    for data in (GOOD | {"website": "spam.example"}, {"website": "x", "email": "bad"}):
        response = await client.post(URL, json=data)
        assert (response.status_code, response.json()) == (201, {"status": "received"})
    assert await stored(session) == 0


async def test_rate_limit(client: AsyncClient, session: AsyncSession) -> None:
    origin = {"Origin": "http://localhost:3000"}
    for _ in range(10):
        # Without TRUSTED_PROXIES, a made-up address does not help.
        headers = {"X-Forwarded-For": f"203.0.113.{_}"}
        assert (await client.post(URL, json=GOOD, headers=headers)).status_code == 201
    response = await client.post(URL, json=GOOD, headers=origin)
    assert response.status_code == 429
    assert response.json()["error"]["code"] == "rate_limited"
    assert response.json()["error"]["fields"] == []
    assert 590 <= int(response.headers["Retry-After"]) <= 600
    assert response.headers["Access-Control-Allow-Origin"] == origin["Origin"]
    assert response.headers["Access-Control-Expose-Headers"] == "Retry-After"
    assert await stored(session) == 10


async def test_rate_limit_is_per_address(app: FastAPI, session: AsyncSession) -> None:
    for host in ("198.51.100.1", "198.51.100.2"):
        transport = ASGITransport(app, client=(host, 1))
        async with AsyncClient(transport=transport, base_url="http://testserver") as client:
            for _ in range(10):
                assert (await client.post(URL, json=GOOD)).status_code == 201


async def test_cors_allows_only_listed_origins(client: AsyncClient) -> None:
    ask = {
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
    }
    good = await client.options(URL, headers={"Origin": "http://localhost:3000"} | ask)
    bad = await client.options(URL, headers={"Origin": "https://evil.example"} | ask)
    assert good.headers["Access-Control-Allow-Origin"] == "http://localhost:3000"
    assert "Access-Control-Allow-Origin" not in bad.headers


async def test_personal_data_never_reaches_the_logs(
    client: AsyncClient,
    session: AsyncSession,
    caplog: pytest.LogCaptureFixture,
    capfd: pytest.CaptureFixture[str],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    caplog.set_level(logging.DEBUG)
    private = {
        "name": "Zubeida Private",
        "email": "zubeida@example.com",
        "phone": "9812345670",
        "message": "my confidential question",
        "consent": True,
    }
    assert (await client.post(URL, json=private)).status_code == 201
    assert (await client.post(URL, json=private | {"phone": "98123456"[:3]})).status_code == 422

    # A database error quotes the whole row, so it must not be logged either.
    async def broken(session: AsyncSession, enquiry: Enquiry) -> None:
        enquiry.status = "not-a-status"
        session.add(enquiry)
        await session.commit()

    monkeypatch.setattr(repositories, "add_enquiry", broken)
    response = await client.post(URL, json=private)
    assert response.status_code == 500
    assert response.json()["error"] == {
        "code": "internal_error",
        "message": "Something went wrong. Try again later.",
        "fields": [],
    }

    captured = capfd.readouterr()
    logs = caplog.text + captured.out + captured.err
    assert "Unexpected IntegrityError 23514" in logs
    for value in ("Zubeida", "zubeida@", "9812345670", "confidential"):
        assert value not in logs
        assert value not in response.text
