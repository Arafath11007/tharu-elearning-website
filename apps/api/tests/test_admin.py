import io
import re
from datetime import UTC, datetime
from typing import Any

import httpx
import pytest
from fastapi import FastAPI
from httpx import AsyncClient
from PIL import Image
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import Settings
from app.media import UploadError, clean_upload
from app.models import Course, Credential, Enquiry, Faq, Module, Profile, ScheduleBlock
from tests.conftest import ORIGIN, PASSWORD

PAGES = [
    "enquiry", "profile", "schedule-block", "credential", "milestone", "course", "module",
    "lesson", "faq", "testimonial", "site-settings",
]  # fmt: skip


def picture(kind: str = "JPEG", size: tuple[int, int] = (40, 50), **options: Any) -> bytes:
    output = io.BytesIO()
    Image.new("RGB", size, "navy").save(output, kind, **options)
    return output.getvalue()


def form_values(html: str) -> dict[str, Any]:
    """What a browser would send back from an edit page."""
    values: dict[str, Any] = {}

    def add(name: str, value: str) -> None:
        values.setdefault(name, []).append(value)

    page = re.sub(r"<template>.*?</template>", "", html, flags=re.S)
    page = page[page.index('<form class="form-page"') :]
    unescape = __import__("html").unescape
    for tag in re.findall(r"<input[^>]*>", page):
        attributes = dict(re.findall(r'([\w-]+)="([^"]*)"', tag))
        kind = attributes.get("type", "text")
        if kind == "file" or (kind == "checkbox" and " checked" not in tag):
            continue
        add(attributes["name"], unescape(attributes.get("value", "")))
    for name, value in re.findall(
        r'<textarea[^>]*name="([^"]+)"[^>]*>(.*?)</textarea>', page, flags=re.S
    ):
        add(name, unescape(value.removeprefix("\r\n")))
    for name, options in re.findall(
        r'<select[^>]*name="([^"]+)"[^>]*>(.*?)</select>', page, flags=re.S
    ):
        chosen = re.search(r'<option selected value="([^"]*)"|value="([^"]*)" selected', options)
        first = re.search(r'value="([^"]*)"', options)
        match = chosen or first
        assert match
        add(name, next(group for group in match.groups() if group is not None))
    values["save"] = ["Save"]
    return values


async def edit(admin: AsyncClient, path: str, **options: Any) -> httpx.Response:
    """Open an edit page, change some values and save."""
    change = options.pop("change", {})
    page = await admin.get(f"/admin/{path}")
    assert page.status_code == 200, page.text
    return await admin.post(f"/admin/{path}", data=form_values(page.text) | change, **options)


async def test_every_page_needs_login(client: AsyncClient, seeded: AsyncSession) -> None:
    paths = ["/admin/"]
    for page in PAGES:
        paths += [f"/admin/{page}/{part}" for part in ("list", "create", "edit/1", "details/1")]
    for path in paths:
        response = await client.get(path)
        assert response.status_code == 302, path
        assert response.headers["location"].endswith("/admin/login")
    for path in ("profile/edit/1", "enquiry/action/mark-closed?pks=1"):
        response = await client.post(f"/admin/{path}", headers={"Origin": ORIGIN})
        assert response.headers["location"].endswith("/admin/login")


async def test_every_page_opens_after_login(admin: AsyncClient, seeded: AsyncSession) -> None:
    seeded.add(
        Enquiry(
            name="<script>alert(1)</script>",
            email="a@example.com",
            message="Hello",
            consented_at=datetime.now(UTC),
        )
    )
    await seeded.commit()
    assert "1 new enquiry" in (await admin.get("/admin/")).text
    for page in PAGES:
        assert (await admin.get(f"/admin/{page}/list")).status_code == 200, page
    for page in PAGES:
        if page in ("testimonial",):
            continue
        assert (await admin.get(f"/admin/{page}/edit/1")).status_code == 200, page
    for page in PAGES:
        if page not in ("enquiry", "profile", "site-settings"):
            assert (await admin.get(f"/admin/{page}/create")).status_code == 200, page
    details = await admin.get("/admin/enquiry/details/1")
    assert "Hello" in details.text
    assert "<script>alert(1)" not in details.text


async def test_login_is_throttled_and_cookie_is_strict(client: AsyncClient) -> None:
    client.headers["Origin"] = ORIGIN
    wrong = {"username": "teacher", "password": "wrong"}
    for _ in range(5):
        assert (await client.post("/admin/login", data=wrong)).status_code == 400
    blocked = await client.post("/admin/login", data=wrong | {"password": PASSWORD})
    assert blocked.status_code == 429
    assert "Too many attempts" in blocked.text
    assert "set-cookie" not in blocked.headers


async def test_session_cookie(client: AsyncClient) -> None:
    data = {"username": "teacher", "password": PASSWORD}
    response = await client.post("/admin/login", data=data, headers={"Origin": ORIGIN})
    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=strict" in cookie and "path=/admin" in cookie
    await client.get("/admin/logout")
    assert (await client.get("/admin/")).status_code == 302


@pytest.mark.parametrize(
    "headers",
    [
        {"Origin": "https://evil.example"},
        {"Origin": "null"},
        {"Origin": ORIGIN, "Sec-Fetch-Site": "cross-site"},
        {"Origin": ORIGIN, "Sec-Fetch-Site": "same-site"},
    ],
)
async def test_cross_site_requests_are_refused(
    admin: AsyncClient, seeded: AsyncSession, headers: dict[str, str]
) -> None:
    for method, path in (("POST", "profile/edit/1"), ("DELETE", "course/delete?pks=1")):
        response = await admin.request(method, f"/admin/{path}", headers=headers)
        assert response.status_code == 403
    del admin.headers["Origin"]
    assert (await admin.post("/admin/profile/edit/1")).status_code == 403


async def test_saving_unchanged_keeps_everything(
    admin: AsyncClient, client: AsyncClient, seeded: AsyncSession
) -> None:
    before = (await client.get("/api/v1/profile")).json()
    course = (await client.get("/api/v1/courses/us-stocks-from-india")).json()
    for path in ("profile/edit/1", "course/edit/4", "schedule-block/edit/5", "module/edit/1"):
        response = await edit(admin, path)
        assert response.status_code == 302, re.findall(r"field-error[^<]*<?", response.text)
    assert (await client.get("/api/v1/profile")).json() == before
    assert (await client.get("/api/v1/courses/us-stocks-from-india")).json() == course


async def test_profile_rows_years_and_photo(
    admin: AsyncClient, client: AsyncClient, seeded: AsyncSession
) -> None:
    change = {
        "years_trading": "13",
        "approach__title": ["One", "Two", ""],
        "approach__body": ["First", "Second\r\n\r\nline", ""],
    }
    files = {"photo_url": ("me.png", picture("PNG"), "image/png")}
    response = await edit(admin, "profile/edit/1", change=change, files=files)
    assert response.status_code == 302, response.text
    body = (await client.get("/api/v1/profile")).json()
    assert body["years_trading"] == 13
    assert body["approach"] == [
        {"title": "One", "body": "First"},
        {"title": "Two", "body": "Second\n\nline"},
    ]
    assert re.fullmatch(r"/media/[0-9a-f]{32}\.png", body["photo_url"])
    assert (await client.get(body["photo_url"])).status_code == 200

    assert (await edit(admin, "profile/edit/1", change={"photo_url__remove": "1"})).is_redirect
    assert (await client.get("/api/v1/profile")).json()["photo_url"] is None


async def test_own_photo_needs_a_description(admin: AsyncClient, seeded: AsyncSession) -> None:
    page = await admin.get("/admin/profile/edit/1")
    values = form_values(page.text)
    del values["photo_is_placeholder"]
    response = await admin.post("/admin/profile/edit/1", data=values)
    assert response.status_code == 400
    assert "Describe the photo" in response.text
    values["photo_alt"] = ["Rajesh at his desk"]
    assert (await admin.post("/admin/profile/edit/1", data=values)).status_code == 302


async def test_half_filled_row_is_refused(admin: AsyncClient, seeded: AsyncSession) -> None:
    change = {"approach__title": ["One"], "approach__body": [""]}
    response = await edit(admin, "profile/edit/1", change=change)
    assert response.status_code == 400
    assert "Fill in every box" in response.text


@pytest.mark.parametrize(
    "content",
    [b"<svg onload=alert(1)>", b"<html></html>", b"GIF89a", b"", b"%PDF-1.7 no end"],
)
async def test_upload_is_checked_by_content(
    admin: AsyncClient, seeded: AsyncSession, content: bytes
) -> None:
    files = {"document_url": ("scan.jpg", content, "image/jpeg")}
    response = await edit(admin, "credential/edit/1", files=files)
    seeded.expire_all()
    if content:
        assert response.status_code == 400
    credential = await seeded.get_one(Credential, 1)
    assert credential.document_url is None


def test_upload_rules() -> None:
    pdf = b"%PDF-1.7\n%%EOF\n"
    assert clean_upload(pdf, allow_pdf=True) == (pdf, "pdf")
    with pytest.raises(UploadError):
        clean_upload(pdf, allow_pdf=False)
    with pytest.raises(UploadError, match="5 MB"):
        clean_upload(picture() + b"0" * (5 * 1024 * 1024), allow_pdf=True)
    for kind, extension in (("JPEG", "jpg"), ("PNG", "png"), ("WEBP", "webp")):
        assert clean_upload(picture(kind), allow_pdf=False)[1] == extension

    place = Image.Exif()
    place[0x010E] = "taken at home"
    clean, _ = clean_upload(picture(exif=place), allow_pdf=False)
    assert b"taken at home" not in clean
    assert max(Image.open(io.BytesIO(clean)).size) <= 2000


async def test_too_large_request_is_refused(admin: AsyncClient) -> None:
    files = {"document_url": ("big.pdf", b"0" * (7 * 1024 * 1024), "application/pdf")}
    assert (await admin.post("/admin/credential/edit/1", files=files)).status_code == 413


async def test_credential_rules(
    admin: AsyncClient, client: AsyncClient, seeded: AsyncSession
) -> None:
    real = {
        "title": "Course certificate",
        "kind": "certificate",
        "issuer": "",
        "identifier": "",
        "issued_on": "2020-01-31",
        "expires_on": "",
        "verify_url": "javascript:alert(1)",
        "sort_order": "",
        "status": "published",
        "save": "Save",
    }
    response = await admin.post("/admin/credential/create", data=real)
    assert response.status_code == 400
    assert "Enter who issued it" in response.text
    assert "starting with https://" in response.text

    fixed = real | {"issuer": "Test issuer", "verify_url": "https://issuer.example/1"}
    files = {"document_url": ("scan.pdf", b"%PDF-1.7\n%%EOF\n", "application/pdf")}
    response = await admin.post("/admin/credential/create", data=fixed, files=files)
    assert response.status_code == 302, response.text
    added = (await client.get("/api/v1/profile")).json()["credentials"][-1]
    assert added["slug"] == "course-certificate"
    assert added["document_url"].endswith(".pdf")
    assert (added["issued_on"], added["is_placeholder"]) == ("2020-01-31", False)

    hidden = await edit(admin, "credential/edit/1", change={"issuer": "Real issuer"})
    assert "You entered real details" in hidden.text


async def test_schedule_create(
    admin: AsyncClient, client: AsyncClient, seeded: AsyncSession
) -> None:
    block = {
        "label": "Late questions",
        "kind": "live_questions",
        "note": "",
        "weekdays": ["5", "1"],
        "start_time": "23:30",
        "end_time": "00:30",
        "sort_order": "",
        "status": "published",
        "save": "Save",
    }
    assert (await admin.post("/admin/schedule-block/create", data=block)).status_code == 302
    added = (await client.get("/api/v1/profile")).json()["schedule"][-1]
    assert (added["weekdays"], added["start"], added["end"]) == ([1, 5], "23:30", "00:30")
    assert (added["is_placeholder"], added["note"]) == (False, None)

    mistakes: list[dict[str, Any]] = [
        {"weekdays": []},
        {"weekdays": ["8"]},
        {"end_time": "23:30"},
        {"kind": "party"},
    ]
    for bad in mistakes:
        response = await admin.post("/admin/schedule-block/create", data=block | bad)
        assert response.status_code == 400, bad
    assert len((await seeded.scalars(select(ScheduleBlock))).all()) == 8


async def test_course_week_lesson_and_question(
    admin: AsyncClient, client: AsyncClient, seeded: AsyncSession
) -> None:
    change = {"who_for": "One\r\n\r\n  Two  ", "price_amount": "5499"}
    assert (await edit(admin, "course/edit/1", change=change)).status_code == 302
    week = {
        "course": "1",
        "week_number": "5",
        "title": "Extra",
        "summary": "More",
        "status": "published",
        "save": "Save",
    }
    assert (await admin.post("/admin/module/create", data=week)).status_code == 302
    seeded.expire_all()
    module = (await seeded.scalars(select(Module).filter_by(title="Extra"))).one()
    lesson = {
        "module": str(module.id),
        "title": "A new lesson",
        "summary": "Text",
        "kind": "video",
        "duration_minutes": "9",
        "note": "",
        "sort_order": "",
        "status": "published",
        "save": "Save",
    }
    for _ in range(2):
        assert (await admin.post("/admin/lesson/create", data=lesson)).status_code == 302
    body = (await client.get("/api/v1/courses/market-foundations")).json()
    assert (body["who_for"], body["price_amount"]) == (["One", "Two"], 5499)
    assert body["modules"][-1]["slug"] == "week-5"
    assert [item["slug"] for item in body["modules"][-1]["lessons"]] == [
        "a-new-lesson",
        "a-new-lesson-2",
    ]

    twice = await admin.post("/admin/module/create", data=week)
    assert twice.status_code == 400
    assert "already has a week with that number" in twice.text

    question = {
        "question": "General?",
        "answer": "Yes",
        "course": "__None",
        "sort_order": "",
        "status": "draft",
        "save": "Save",
    }
    assert (await admin.post("/admin/faq/create", data=question)).status_code == 302
    faq = (await seeded.scalars(select(Faq).filter_by(slug="general"))).one()
    assert (faq.course_id, faq.status) == (None, "draft")
    assert (await edit(admin, "course/edit/1", change={"price_amount": "-1"})).status_code == 400


async def test_enquiry_status_words_and_deletion(
    admin: AsyncClient, seeded: AsyncSession, caplog: pytest.LogCaptureFixture
) -> None:
    seeded.add_all(
        [
            Enquiry(name=name, email=f"{name}@example.com", consented_at=datetime.now(UTC))
            for name in ("asha", "vikram")
        ]
    )
    await seeded.commit()

    async def statuses() -> list[str]:
        seeded.expire_all()
        rows = await seeded.scalars(select(Enquiry).order_by(Enquiry.id))
        return [row.status for row in rows]

    response = await admin.post("/admin/enquiry/action/mark-contacted?pks=1")
    assert response.status_code == 303
    assert await statuses() == ["contacted", "new"]
    data = {"status": "closed", "name": "changed", "save": "Save"}
    assert (await admin.post("/admin/enquiry/edit/1", data=data)).status_code == 302
    assert await statuses() == ["closed", "new"]
    assert (await seeded.get_one(Enquiry, 1)).name == "asha"
    assert (await admin.post("/admin/enquiry/edit/1", data={"status": "x"})).status_code == 400

    table = re.compile(r"<tbody>.*</tbody>", re.S)
    listed = table.search((await admin.get("/admin/enquiry/list?status=new")).text)
    assert listed and "vikram" in listed[0] and "asha" not in listed[0]
    listed = table.search((await admin.get("/admin/enquiry/list?search=asha@")).text)
    assert listed and "asha" in listed[0] and "vikram" not in listed[0]
    assert "asha" not in caplog.text

    assert (await admin.get("/admin/enquiry/create")).status_code == 403
    assert (await admin.delete("/admin/enquiry/delete?pks=1")).status_code == 200
    assert await statuses() == ["new"]


async def test_saving_refreshes_the_site_and_survives_failure(
    app: FastAPI,
    admin: AsyncClient,
    seeded: AsyncSession,
    settings: Settings,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    calls: list[tuple[str, dict[str, str]]] = []
    answer: httpx.Response | Exception = httpx.Response(200, json={"revalidated": True})

    async def post(self: Any, url: str, *, headers: dict[str, str]) -> httpx.Response:
        calls.append((url, headers))
        if isinstance(answer, Exception):
            raise answer
        return answer

    monkeypatch.setattr("app.revalidate.httpx.AsyncClient.post", post)
    # The test client itself must keep working.
    real_post = AsyncClient.request

    async def save() -> httpx.Response:
        page = await admin.get("/admin/faq/edit/1")
        return await real_post(admin, "POST", "/admin/faq/edit/1", data=form_values(page.text))

    assert (await save()).status_code == 302
    await app.state.revalidator.drain()
    assert calls == [
        ("http://web.invalid/api/revalidate", {"x-revalidate-secret": "r" * 32}),
    ]
    answer = httpx.ConnectError("down")
    assert (await save()).status_code == 302
    await app.state.revalidator.drain()
    assert len(calls) == 2


async def test_deleting_a_course_removes_its_weeks(
    admin: AsyncClient, seeded: AsyncSession
) -> None:
    assert (await admin.delete("/admin/course/delete?pks=1")).status_code == 200
    seeded.expire_all()
    assert await seeded.get(Course, 1) is None
    assert (await seeded.scalars(select(Module).filter_by(course_id=1))).all() == []
    assert (await admin.delete("/admin/profile/delete?pks=1")).status_code == 403
    assert await seeded.get(Profile, 1) is not None
