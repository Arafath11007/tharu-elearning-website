import html
import io
import re
from datetime import UTC, datetime
from typing import Any

import httpx
import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from PIL import Image
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession
from wtforms import Form

from app.admin.fields import RowsField, UploadField
from app.admin.views import VIEWS
from app.config import Settings
from app.media import UploadError, clean_upload, save_media
from app.models import (
    MEDIA_COLUMNS,
    Course,
    Credential,
    Enquiry,
    Faq,
    Milestone,
    Module,
    Profile,
    ScheduleBlock,
)
from tests.conftest import ORIGIN, PASSWORD

PAGES = [
    "enquiry", "profile", "schedule-block", "credential", "milestone", "course", "module",
    "lesson", "faq", "testimonial", "site-settings", "market-company", "market-data-settings",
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
        assert "/admin/login" in response.headers["location"]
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
        if page not in ("enquiry", "profile", "site-settings", "market-data-settings"):
            assert (await admin.get(f"/admin/{page}/create")).status_code == 200, page
    details = await admin.get("/admin/enquiry/details/1")
    assert "Hello" in details.text
    assert "<script>alert(1)" not in details.text


async def test_no_group_of_tick_boxes_is_required_one_by_one(
    admin: AsyncClient, seeded: AsyncSession
) -> None:
    """A browser applies "required" to each box, so a single day could never be saved."""
    for page in PAGES:
        for part in ("create", "edit/1"):
            html = (await admin.get(f"/admin/{page}/{part}")).text
            for tag in re.findall(r"<input[^>]*>", html):
                assert not ('type="checkbox"' in tag and " required" in tag), (page, tag)


async def test_admin_allows_no_inline_scripts_or_styles(
    admin: AsyncClient, seeded: AsyncSession
) -> None:
    seeded.add(Enquiry(name="A", email="a@example.com", consented_at=datetime.now(UTC)))
    await seeded.commit()
    paths = ["", "enquiry/details/1", "nothing-here/list", "too-large"]
    paths += [f"{page}/{part}" for page in PAGES for part in ("list", "create", "edit/1")]
    # After a save, with its message.
    await admin.post("/admin/enquiry/edit/1", data={"status": "new", "save": "Save"})
    for path in paths:
        response = await admin.get(f"/admin/{path}")
        policy = response.headers["content-security-policy"]
        assert "script-src 'self'" in policy and "unsafe" not in policy
        assert not re.search(r"<script(?![^>]* src=)|<style|\sstyle=|\son\w+=", response.text), path
    refused = await admin.post("/admin/profile/edit/1", headers={"Origin": "https://evil.example"})
    assert "content-security-policy" in refused.headers


async def test_messages_after_saving(admin: AsyncClient, seeded: AsyncSession) -> None:
    async def message(path: str, change: dict[str, Any]) -> str:
        response = await edit(admin, path, change=change)
        assert response.status_code == 302, response.text
        page = (await admin.get(response.headers["location"])).text
        shown = re.findall(r"notice[^>]*><div>(.*?)</div>", page, re.S)
        assert len(shown) == 1
        assert "notice" not in (await admin.get("/admin/course/list")).text
        return html.unescape(str(shown[0]))

    title = "Market foundations"
    assert await message("course/edit/1", {}) == f'Saved. "{title}" is on the site.'
    assert await message("course/edit/1", {"status": "draft"}) == (
        f'Saved as a draft. "{title}" is not on the site. '
        "To show it, set Status to Published and save."
    )
    assert "because its course is a draft" in await message("module/edit/1", {})
    assert "because its course is a draft" in await message("lesson/edit/1", {})
    await message("module/edit/1", {"status": "draft"})
    assert "because its week is a draft" in await message("lesson/edit/1", {})
    assert await message("schedule-block/edit/1", {}) == (
        'Saved. The site shows this as "Example hours".'
    )
    assert await message("credential/edit/1", {}) == (
        'Saved. The site shows this as "Not published yet".'
    )
    assert "on the site" in await message("profile/edit/1", {})


async def test_lists_say_what_the_site_shows(admin: AsyncClient, seeded: AsyncSession) -> None:
    for page, words in (
        ("credential", "Not published yet"),
        ("milestone", "Not published yet"),
        ("schedule-block", "Example hours"),
        ("profile", "Placeholder photo"),
    ):
        table = (await admin.get(f"/admin/{page}/list")).text.split("<tbody>")[1]
        assert words in table.split("</tbody>")[0], page
        assert "fa-check" not in table and "fa-times text-danger" not in table


async def test_week_and_lesson_need_their_parent(admin: AsyncClient, seeded: AsyncSession) -> None:
    week = {"course": "__None", "week_number": "9", "title": "T", "summary": "S"}
    lesson = {"module": "__None", "title": "T", "summary": "S", "kind": "video"}
    for path, data in (("module", week), ("lesson", lesson | {"duration_minutes": "9"})):
        data |= {"status": "draft", "save": "Save"}
        response = await admin.post(f"/admin/{path}/create", data=data)
        assert response.status_code == 400
        assert "TypeError" not in response.text and "int()" not in response.text, path


LOGIN = {"username": "teacher", "password": PASSWORD}


@pytest.mark.parametrize(
    "path", ["enquiry/details/7", "enquiry/list?status=new&alert_status=failed", "profile/edit/1"]
)
async def test_login_leads_to_the_page_that_was_asked_for(client: AsyncClient, path: str) -> None:
    client.headers["Origin"] = ORIGIN
    sent = (await client.get(f"/admin/{path}")).headers["location"]
    # A typing mistake must not lose it.
    wrong = await client.post(sent, data=LOGIN | {"password": "wrong"})
    again = re.search(r'<form[^>]*action="([^"]*)"', wrong.text)
    assert again
    response = await client.post(html.unescape(again[1]), data=LOGIN)
    assert (response.status_code, response.headers["location"]) == (302, f"/admin/{path}")


@pytest.mark.parametrize(
    "wanted",
    [
        "https://evil.example/admin/", "//evil.example/admin/", "/\\evil.example",
        "\\\\evil.example", "/admin/../evil", "/admin/%2e%2e/evil",
        "/admin/..//evil.example", "/admin/\\evil.example",
        "/admin/enquiry/list\r\nSet-Cookie: a=b", "/admin/enquiry/list?a=\n", "/admin@evil.example",
        "javascript:alert(1)", " /admin/x", "/adminevil", "/docs", "/admin/logout",
        "/admin/login", "",
    ],
)  # fmt: skip
async def test_login_never_leads_out_of_the_admin(client: AsyncClient, wanted: str) -> None:
    response = await client.post(
        "/admin/login", params={"next": wanted}, data=LOGIN, headers={"Origin": ORIGIN}
    )
    assert response.status_code == 302
    assert response.headers["location"] == f"{ORIGIN}/admin/"


async def test_login_is_throttled_and_cookie_is_strict(client: AsyncClient) -> None:
    client.headers["Origin"] = ORIGIN
    wrong = {"username": "teacher", "password": "wrong"}
    for _ in range(5):
        assert (await client.post("/admin/login", data=wrong)).status_code == 400
    blocked = await client.post("/admin/login", data=wrong | {"password": PASSWORD})
    assert blocked.status_code == 429
    assert "Too many attempts" in blocked.text
    assert "set-cookie" not in blocked.headers


async def test_session_cookie(app: FastAPI, client: AsyncClient) -> None:
    data = {"username": "teacher", "password": PASSWORD}
    response = await client.post("/admin/login", data=data, headers={"Origin": ORIGIN})
    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=strict" in cookie and "path=/admin" in cookie
    copied = {"Cookie": response.headers["set-cookie"].split(";")[0]}
    async with AsyncClient(transport=ASGITransport(app), base_url=ORIGIN) as thief:
        assert (await thief.get("/admin/", headers=copied)).status_code == 200
        await client.get("/admin/logout")
        assert (await client.get("/admin/")).status_code == 302
        refused = await thief.get("/admin/enquiry/list", headers=copied)
        assert "/admin/login" in refused.headers["location"]


async def test_login_ends_after_eight_idle_hours(
    app: FastAPI, admin: AsyncClient, session: AsyncSession
) -> None:
    last_used = app.state.admin_auth._last_used
    for session_id in last_used:
        last_used[session_id] -= 7 * 60 * 60
    assert (await admin.get("/admin/")).status_code == 200
    for session_id in last_used:
        last_used[session_id] -= 9 * 60 * 60
    assert (await admin.get("/admin/")).status_code == 302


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
    files = {"photo_url": ("me.png", picture("PNG"), "image/png")}
    response = await admin.post("/admin/profile/edit/1", data=values, files=files)
    assert response.status_code == 400
    assert "Describe the photo" in response.text
    # The file is gone from the form, so the form says so and shows the current photo.
    assert "Choose it again" in response.text
    assert 'src="/media/stand-in-teacher.jpg"' in response.text
    assert "Nothing was saved yet" in response.text
    assert "Please correct the errors" not in response.text

    values["photo_alt"] = ["Rajesh at his desk"]
    assert (await admin.post("/admin/profile/edit/1", data=values, files=files)).status_code == 302


async def test_stand_in_photo_keeps_its_mark(
    admin: AsyncClient, client: AsyncClient, seeded: AsyncSession
) -> None:
    values = form_values((await admin.get("/admin/profile/edit/1")).text)
    del values["photo_is_placeholder"]
    values["photo_alt"] = ["Rajesh at his desk"]
    response = await admin.post("/admin/profile/edit/1", data=values)
    assert response.status_code == 400
    assert "Upload your own photo first" in response.text
    assert (await client.get("/api/v1/profile")).json()["photo_is_placeholder"] is True


def announcement(text: str, label: str = "", path: str = "") -> dict[str, str]:
    return {
        "announcement_text": text,
        "announcement_link_label": label,
        "announcement_link_path": path,
    }


@pytest.mark.parametrize(
    ("change", "expected"),
    [
        (announcement(""), None),
        (announcement("   ", "Courses", "/courses"), None),
        (announcement("News"), {"text": "News", "link_label": None, "link_path": None}),
        (announcement("News", "  ", " "), {"text": "News", "link_label": None, "link_path": None}),
        (
            announcement(f" {'é' * 90} ", "x" * 30, "/courses?market=us&level=beginner#top"),
            {
                "text": "é" * 90,
                "link_label": "x" * 30,
                "link_path": "/courses?market=us&level=beginner#top",
            },
        ),
        (announcement("N", "Home", "/"), {"text": "N", "link_label": "Home", "link_path": "/"}),
    ],
)
async def test_announcement_is_saved_and_refreshes_the_site(
    app: FastAPI,
    admin: AsyncClient,
    client: AsyncClient,
    seeded: AsyncSession,
    monkeypatch: pytest.MonkeyPatch,
    change: dict[str, str],
    expected: dict[str, str | None] | None,
) -> None:
    refreshes: list[bool] = []
    monkeypatch.setattr(app.state.revalidator, "trigger", lambda: refreshes.append(True))
    response = await edit(admin, "profile/edit/1", change=change)
    assert response.status_code == 302, response.text
    assert (await client.get("/api/v1/profile")).json()["announcement"] == expected
    assert refreshes == [True]


async def test_market_chart_chooser_switches_between_sources_and_refreshes_the_site(
    app: FastAPI,
    admin: AsyncClient,
    client: AsyncClient,
    seeded: AsyncSession,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    refreshes: list[bool] = []
    monkeypatch.setattr(app.state.revalidator, "trigger", lambda: refreshes.append(True))
    page = (await admin.get("/admin/profile/edit/1")).text
    assert "Market chart on Home" in page
    assert "Practice trade heading" in page
    assert "on the live site only after your lawyer and" in page
    assert "TradingView chart, recent prices (needs legal OK)" in page
    assert "only once you have a data" in page
    values = form_values(page)
    assert values["market_chart_source"] == ["off"]

    for choice in ("tradingview", "own", "off"):
        changed = values | {"market_chart_source": [choice]}
        assert (await admin.post("/admin/profile/edit/1", data=changed)).status_code == 302
        assert (await client.get("/api/v1/profile")).json()["market_chart_source"] == choice
        saved = form_values((await admin.get("/admin/profile/edit/1")).text)
        assert saved["market_chart_source"] == [choice]
    assert refreshes == [True, True, True]

    wrong = values | {"market_chart_source": ["live"]}
    assert (await admin.post("/admin/profile/edit/1", data=wrong)).status_code == 400
    assert (await client.get("/api/v1/profile")).json()["market_chart_source"] == "off"


async def test_menu_names_the_announcement_and_chart(
    admin: AsyncClient, seeded: AsyncSession
) -> None:
    assert "Profile, photo, announcement, chart" in (await admin.get("/admin/")).text


BAD_PATH = "Enter a page of this site, starting with one /"


@pytest.mark.parametrize(
    ("change", "message"),
    [
        (announcement("x" * 91), "This has 91 characters. Shorten it to 90 or fewer."),
        (announcement("N", "x" * 31, "/"), "This has 31 characters. Shorten it to 30 or fewer."),
        (announcement("One\nTwo"), "Keep this on one line."),
        (announcement("N", "Courses"), "Add the link page, or empty the link words too."),
        (announcement("N", "", "/courses"), "Add the link words, or empty the link page too."),
        # A hidden bar keeps its link, so the link must still be complete.
        (announcement("", "Courses"), "Add the link page, or empty the link words too."),
        *(
            (announcement("N", "Courses", path), BAD_PATH)
            for path in (
                "courses", "//evil.example", "///evil.example", "/\\evil.example",
                "\\\\evil.example", "/a/..//evil.example", "https://evil.example",
                "javascript:alert(1)", "mailto:a@example.com", "/\t/evil.example",
                "/\n/evil.example", "/two words", "/a\x1fb",
            )
        ),
    ],
)  # fmt: skip
async def test_wrong_announcement_is_refused(
    admin: AsyncClient,
    client: AsyncClient,
    seeded: AsyncSession,
    change: dict[str, str],
    message: str,
) -> None:
    before = (await client.get("/api/v1/profile")).json()
    response = await edit(admin, "profile/edit/1", change=change)
    assert response.status_code == 400
    assert message in html.unescape(response.text)
    assert (await client.get("/api/v1/profile")).json() == before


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
    back = {"Referer": f"{ORIGIN}/admin/credential/edit/1"}
    response = await admin.post("/admin/credential/edit/1", files=files, headers=back)
    assert response.status_code == 413
    assert "The limit is 5 MB" in response.text and "EduFex admin" in response.text
    assert 'href="/admin/credential/edit/1"' in response.text
    elsewhere = {"Referer": "https://evil.example/admin/x"}
    response = await admin.post("/admin/credential/edit/1", files=files, headers=elsewhere)
    assert "evil" not in response.text
    await admin.get("/admin/logout")
    response = await admin.post("/admin/credential/edit/1", files=files)
    assert response.headers["location"].endswith("/admin/login")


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


PDF = b"%PDF-1.7\n%%EOF\n"


def files_in(settings: Settings) -> set[str]:
    return {f"/media/{path.name}" for path in settings.media_dir.iterdir()}


async def with_document(session: AsyncSession, settings: Settings) -> str:
    """Gives the first credential an uploaded file."""
    path = save_media(settings.media_dir, PDF, "pdf")
    (await session.get_one(Credential, 1)).document_url = path
    await session.commit()
    return path


async def document(session: AsyncSession) -> str | None:
    session.expire_all()
    return (await session.get_one(Credential, 1)).document_url


async def test_replaced_file_is_deleted(
    admin: AsyncClient, seeded: AsyncSession, settings: Settings
) -> None:
    old = await with_document(seeded, settings)
    assert (await edit(admin, "credential/edit/1")).status_code == 302
    assert old in files_in(settings)  # saving without a new file keeps it

    files = {"document_url": ("new.pdf", PDF, "application/pdf")}
    assert (await edit(admin, "credential/edit/1", files=files)).status_code == 302
    new = await document(seeded)
    assert new and new != old
    assert old not in files_in(settings) and new in files_in(settings)

    change = {"document_url__remove": "1"}
    assert (await edit(admin, "credential/edit/1", change=change)).status_code == 302
    assert await document(seeded) is None
    assert new not in files_in(settings)


async def test_deleting_an_entry_deletes_its_file(
    admin: AsyncClient, seeded: AsyncSession, settings: Settings
) -> None:
    old = await with_document(seeded, settings)
    assert (await admin.delete("/admin/credential/delete?pks=1,2")).status_code == 200
    assert old not in files_in(settings)


@pytest.mark.parametrize("prefix", ["", "https://edufex.example"])
async def test_file_used_by_another_row_is_kept(
    admin: AsyncClient, seeded: AsyncSession, settings: Settings, prefix: str
) -> None:
    shared = await with_document(seeded, settings)
    (await seeded.get_one(Milestone, 1)).evidence_url = prefix + shared
    await seeded.commit()
    assert (await admin.delete("/admin/credential/delete?pks=1")).status_code == 200
    assert shared in files_in(settings)
    assert (await admin.delete("/admin/milestone/delete?pks=1")).status_code == 200
    assert (shared in files_in(settings)) is bool(prefix)


@pytest.mark.parametrize("failure", ["validation", "database"])
async def test_failed_save_keeps_the_old_file_only(
    admin: AsyncClient, seeded: AsyncSession, settings: Settings, failure: str
) -> None:
    old = await with_document(seeded, settings)
    change = {"verify_url": "not a link"}
    if failure == "database":
        change = {"title": "refused by the database"}
        await seeded.execute(
            text("ALTER TABLE credentials ADD CONSTRAINT refuse CHECK (title NOT LIKE 'refused%')")
        )
        await seeded.commit()
    before = files_in(settings)
    try:
        files = {"document_url": ("new.pdf", PDF, "application/pdf")}
        response = await edit(admin, "credential/edit/1", change=change, files=files)
    finally:
        if failure == "database":
            await seeded.execute(text("ALTER TABLE credentials DROP CONSTRAINT refuse"))
            await seeded.commit()
    assert response.status_code == 400
    assert await document(seeded) == old
    assert files_in(settings) == before  # the refused upload is not left behind


async def test_bundled_photo_and_outside_addresses_are_never_deleted(
    admin: AsyncClient, seeded: AsyncSession, settings: Settings
) -> None:
    files = {"photo_url": ("me.png", picture("PNG"), "image/png")}
    assert (await edit(admin, "profile/edit/1", files=files)).status_code == 302
    assert "/media/stand-in-teacher.jpg" in files_in(settings)

    path = save_media(settings.media_dir, PDF, "pdf")
    (await seeded.get_one(Milestone, 1)).evidence_url = f"https://other.example{path}"
    (await seeded.get_one(Milestone, 2)).evidence_url = "/media/../outside.pdf"
    await seeded.commit()
    (settings.media_dir.parent / "outside.pdf").write_bytes(PDF)
    assert (await admin.delete("/admin/milestone/delete?pks=1,2")).status_code == 200
    assert path in files_in(settings)
    assert (settings.media_dir.parent / "outside.pdf").exists()


async def test_file_that_cannot_be_deleted_does_not_break_the_save(
    admin: AsyncClient,
    seeded: AsyncSession,
    settings: Settings,
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    old = await with_document(seeded, settings)

    def refuse(*args: Any) -> None:
        raise PermissionError(f"private detail {old}")

    monkeypatch.setattr("app.admin.base.delete_media", refuse)
    files = {"document_url": ("new.pdf", PDF, "application/pdf")}
    assert (await edit(admin, "credential/edit/1", files=files)).status_code == 302
    assert await document(seeded) != old
    assert "Could not delete an unused upload: PermissionError" in caplog.text
    assert "private detail" not in caplog.text and old not in caplog.text


def test_every_upload_field_is_checked_before_a_file_is_deleted() -> None:
    fields = {
        (view.model, name)
        for view in VIEWS
        for name, field in view.form_overrides.items()
        if field is UploadField
    }
    assert fields == {(column.class_, column.key) for column in MEDIA_COLUMNS}


def test_move_up_meets_only_rows() -> None:
    """The button swaps a row with the element before it, and new rows go before "Add
    another". The hidden blank row once sat in between, so a new row did not move.
    """

    class Example(Form):
        steps = RowsField(parts={"title": "Title", "body": "Text"})

    html = str(Example(data={"steps": [{"title": "One", "body": "Text"}]}).steps())
    rows, after = html.split('<button type="button" class="btn" data-rows-add>')
    assert rows.count("data-rows-item") == 1
    assert "<template>" not in rows
    assert "<template>" in after
