from datetime import time
from typing import Any

import pytest
from fastapi import FastAPI
from httpx import AsyncClient
from sqlalchemy import event
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import (
    Course,
    Credential,
    Faq,
    Lesson,
    Milestone,
    Module,
    Profile,
    ScheduleBlock,
    SiteSettings,
    Testimonial,
)

LIST_KEYS = [
    "slug", "title", "summary", "market", "level", "delivery", "duration_weeks",
    "lesson_count", "total_minutes", "format", "prerequisites", "price_amount", "price_currency",
]  # fmt: skip
DETAIL_KEYS = [
    "description", "who_for", "who_not_for", "outcomes", "format_details", "modules", "faqs",
]  # fmt: skip
PROFILE_KEYS = [
    "slug", "name", "headline", "short_bio", "story", "vision", "mission", "years_trading",
    "photo_url", "photo_alt", "photo_is_placeholder", "approach", "markets", "class_steps",
    "schedule", "milestones", "credentials", "testimonials", "announcement",
    "market_chart_enabled", "site",
]  # fmt: skip
NOT_FOUND = {"code": "not_found", "message": "We could not find that.", "fields": []}


def course(slug: str, **values: Any) -> Course:
    defaults: dict[str, Any] = {
        "title": slug.title(),
        "summary": "Summary",
        "description": "Description",
        "market": "india",
        "level": "beginner",
        "delivery": "recorded",
        "duration_weeks": 4,
        "format": "Recorded",
        "prerequisites": "None",
        "price_amount": 4999,
        "status": "published",
    }
    return Course(slug=slug, **defaults | values)


def module(number: int, status: str, lessons: list[Lesson]) -> Module:
    return Module(
        slug=f"week-{number}",
        week_number=number,
        sort_order=number,
        title="Week",
        summary="Summary",
        status=status,
        lessons=lessons,
    )


def lesson(slug: str, status: str = "published", minutes: int = 10, order: int = 0) -> Lesson:
    return Lesson(
        slug=slug,
        title=slug,
        summary="Summary",
        kind="video",
        duration_minutes=minutes,
        status=status,
        sort_order=order,
    )


async def slugs(client: AsyncClient, query: str = "") -> list[str]:
    response = await client.get(f"/api/v1/courses{query}")
    assert response.status_code == 200
    return [item["slug"] for item in response.json()["items"]]


async def test_profile_has_the_contract_shape(client: AsyncClient, seeded: AsyncSession) -> None:
    response = await client.get("/api/v1/profile")
    assert response.status_code == 200
    body = response.json()
    assert list(body) == PROFILE_KEYS
    assert body["years_trading"] == 12
    assert body["photo_url"] == "/media/stand-in-teacher.jpg"
    assert body["photo_is_placeholder"] is True
    assert body["schedule"][4] == {
        "slug": "live-class",
        "kind": "live_class",
        "label": "Live class",
        "weekdays": [2, 4],
        "start": "19:30",
        "end": "20:30",
        "note": "For students on a course that includes live sessions.",
        "is_placeholder": True,
    }
    assert list(body["milestones"][0]) == [
        "slug", "kind", "title", "body", "start_year", "end_year", "evidence_url", "is_placeholder",
    ]  # fmt: skip
    assert list(body["credentials"][0]) == [
        "slug", "kind", "title", "issuer", "identifier", "issued_on", "expires_on",
        "document_url", "verify_url", "is_placeholder",
    ]  # fmt: skip
    assert body["testimonials"] == []
    assert body["announcement"] == {
        "text": "Every syllabus is open to read.",
        "link_label": "See the courses",
        "link_path": "/courses",
    }
    assert body["market_chart_enabled"] is False
    assert "mostly recorded courses" in body["short_bio"]
    assert body["approach"][0]["title"] == "Decide the loss first"
    assert body["class_steps"][1]["body"].startswith("In the chart exercises")
    assert list(body["site"]) == [
        "site_name", "tagline", "contact_email", "contact_phone", "short_disclaimer",
    ]  # fmt: skip


async def test_profile_hides_every_kind_of_draft(client: AsyncClient, seeded: AsyncSession) -> None:
    hidden = course("hidden-course", title="Hidden course", status="draft")
    seeded.add_all(
        [
            ScheduleBlock(
                slug="d", kind="review", label="Draft", weekdays=[1],
                start_time=time(9), end_time=time(10),
            ),
            Milestone(slug="d", kind="career", title="Draft", body="Draft"),
            Credential(slug="d", kind="certificate", title="Draft"),
            Testimonial(slug="d", quote="Draft", author_name="Draft"),
            Testimonial(
                slug="p", quote="Shown", author_name="A", status="published", course=hidden
            ),
        ]
    )  # fmt: skip
    await seeded.commit()
    response = await client.get("/api/v1/profile")
    assert "Draft" not in response.text
    assert "Hidden course" not in response.text
    assert response.json()["testimonials"] == [
        {"quote": "Shown", "author_name": "A", "course_title": None}
    ]


async def test_profile_is_404_when_not_published(
    client: AsyncClient, session: AsyncSession
) -> None:
    response = await client.get("/api/v1/profile")
    assert (response.status_code, response.json()) == (404, {"error": NOT_FOUND})
    session.add(
        Profile(
            slug="r", name="R", headline="h", short_bio="s", story="s", vision="v",
            mission="m", years_trading=1,
        )
    )  # fmt: skip
    session.add(
        SiteSettings(slug="s", site_name="S", tagline="t", short_disclaimer="d", status="published")
    )
    await session.commit()
    assert (await client.get("/api/v1/profile")).status_code == 404


async def test_course_list_shape_order_and_totals(
    client: AsyncClient, session: AsyncSession
) -> None:
    first = course("first", sort_order=1)
    first.modules = [
        module(1, "published", [lesson("a", minutes=10), lesson("b", "draft", minutes=100)]),
        module(2, "draft", [lesson("c", minutes=1000)]),
    ]
    tie = course("tie", sort_order=2)
    session.add(tie)
    await session.flush()
    session.add_all([course("tie-later", sort_order=2), first, course("gone", status="draft")])
    await session.commit()

    response = await client.get("/api/v1/courses")
    items = response.json()["items"]
    assert [item["slug"] for item in items] == ["first", "tie", "tie-later"]
    assert list(items[0]) == LIST_KEYS
    assert (items[0]["lesson_count"], items[0]["total_minutes"]) == (1, 10)
    assert (items[1]["lesson_count"], items[1]["total_minutes"]) == (0, 0)
    assert (items[0]["price_amount"], items[0]["price_currency"]) == (4999, "INR")


async def test_course_filters(client: AsyncClient, seeded: AsyncSession) -> None:
    foundations, price_action = "market-foundations", "reading-price-action"
    risk, us = "risk-and-position-sizing", "us-stocks-from-india"
    assert await slugs(client) == [foundations, price_action, risk, us]
    assert await slugs(client, "?market=india") == [foundations, price_action, risk]
    assert await slugs(client, "?market=us") == [price_action, risk, us]
    assert await slugs(client, "?level=beginner") == [foundations, risk]
    assert await slugs(client, "?level=intermediate") == [price_action, risk, us]
    assert await slugs(client, "?market=us&level=beginner") == [risk]


async def test_no_match_is_an_empty_list(client: AsyncClient, session: AsyncSession) -> None:
    response = await client.get("/api/v1/courses?market=us")
    assert (response.status_code, response.json()) == (200, {"items": []})


@pytest.mark.parametrize("query", ["market=both", "market=uk", "level=all_levels", "market="])
async def test_other_filter_values_are_422(client: AsyncClient, query: str) -> None:
    response = await client.get(f"/api/v1/courses?{query}")
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert [field["field"] for field in error["fields"]] == [query.split("=")[0]]


async def test_course_detail_hides_nested_drafts(
    client: AsyncClient, session: AsyncSession
) -> None:
    item = course("one")
    item.modules = [
        module(2, "published", []),
        module(1, "published", [lesson("z", order=2), lesson("y", order=1), lesson("no", "draft")]),
        module(3, "draft", [lesson("in-draft-week")]),
    ]
    item.faqs = [
        Faq(slug="shown", question="Q", answer="A", status="published"),
        Faq(slug="hidden", question="Q", answer="A"),
    ]
    session.add(item)
    await session.commit()

    response = await client.get("/api/v1/courses/one")
    assert response.status_code == 200
    body = response.json()
    assert set(body) == {*LIST_KEYS, *DETAIL_KEYS}
    assert [week["slug"] for week in body["modules"]] == ["week-1", "week-2"]
    assert [row["slug"] for row in body["modules"][0]["lessons"]] == ["y", "z"]
    assert body["modules"][0]["lessons"][0] == {
        "slug": "y", "title": "y", "summary": "Summary", "kind": "video",
        "duration_minutes": 10, "note": None,
    }  # fmt: skip
    assert body["faqs"] == [{"slug": "shown", "question": "Q", "answer": "A"}]
    assert (body["lesson_count"], body["total_minutes"]) == (2, 20)


@pytest.mark.parametrize("slug", ["hidden", "unknown", "%00"])
async def test_draft_and_unknown_courses_are_404(
    client: AsyncClient, session: AsyncSession, slug: str
) -> None:
    session.add(course("hidden", status="draft"))
    await session.commit()
    response = await client.get(f"/api/v1/courses/{slug}")
    assert (response.status_code, response.json()) == (404, {"error": NOT_FOUND})


async def test_list_and_detail_totals_agree(client: AsyncClient, seeded: AsyncSession) -> None:
    for item in (await client.get("/api/v1/courses")).json()["items"]:
        detail = (await client.get(f"/api/v1/courses/{item['slug']}")).json()
        assert {key: detail[key] for key in LIST_KEYS} == item


async def test_course_detail_uses_few_queries(
    app: FastAPI, client: AsyncClient, seeded: AsyncSession
) -> None:
    statements: list[str] = []
    engine = app.state.sessions.kw["bind"].sync_engine

    def record(*args: Any) -> None:
        statements.append(args[2])

    event.listen(engine, "before_cursor_execute", record)
    try:
        await client.get("/api/v1/courses/reading-price-action")
    finally:
        event.remove(engine, "before_cursor_execute", record)
    assert len(statements) == 4  # course, modules, lessons, questions


async def test_seeded_questions_start_with_experience(
    client: AsyncClient, seeded: AsyncSession
) -> None:
    items = (await client.get("/api/v1/faqs")).json()["items"]
    assert [item["slug"] for item in items[:2]] == ["need-experience", "recorded-or-live"]
    assert "fully live" not in items[1]["answer"]


async def test_faqs_are_general_and_published(client: AsyncClient, session: AsyncSession) -> None:
    session.add_all(
        [
            Faq(slug="b", question="Q", answer="A", status="published", sort_order=2),
            Faq(slug="a", question="Q", answer="A", status="published", sort_order=1),
            Faq(slug="draft", question="Q", answer="A"),
            Faq(slug="c", question="Q", answer="A", status="published", course=course("x")),
        ]
    )
    await session.commit()
    items = (await client.get("/api/v1/faqs")).json()["items"]
    assert [item["slug"] for item in items] == ["a", "b"]
    assert list(items[0]) == ["slug", "question", "answer"]


@pytest.mark.parametrize(("method", "path"), [("GET", "/nope"), ("GET", "/api/v1/enquiries")])
async def test_unknown_paths_use_the_error_shape(
    client: AsyncClient, method: str, path: str
) -> None:
    response = await client.request(method, path)
    assert (response.status_code, response.json()) == (404, {"error": NOT_FOUND})


async def test_health(client: AsyncClient) -> None:
    response = await client.get("/health")
    assert (response.status_code, response.json()) == (200, {"status": "ok"})


async def test_media_is_served_without_listing(client: AsyncClient, seeded: AsyncSession) -> None:
    photo = await client.get("/media/stand-in-teacher.jpg")
    assert photo.headers["content-type"] == "image/jpeg"
    assert photo.headers["x-content-type-options"] == "nosniff"
    assert (await client.get("/media/")).status_code == 404
    assert (await client.get("/media/..%2f..%2fetc%2fpasswd")).status_code == 404
