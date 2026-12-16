"""Enquiry alerts, against a small mail server on this computer."""

import asyncio
import base64
import logging
import ssl
import time
from collections.abc import AsyncIterator, Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from email import message_from_bytes, policy
from email.message import EmailMessage
from pathlib import Path
from typing import Any

import pytest
import trustme
from fastapi import FastAPI
from httpx import AsyncClient
from pydantic import SecretStr, ValidationError
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app import alerts as alerts_module
from app.alerts import Alerts
from app.config import Settings
from app.models import Course, Enquiry
from app.openapi import schema_text
from tests.test_operations import PRODUCTION

URL = "/api/v1/enquiries"
TEACHER = "teacher@example.com"
GOOD = {"name": "Asha Rao", "email": "asha.rao@example.com", "consent": True}
TEST_BUTTON = "/admin/site-settings/action/send-test-email"


@dataclass
class MailServer:
    """Speaks just enough SMTP."""

    port: int = 0
    refuse: int = 0
    """How many messages to refuse before taking one."""
    tls: ssl.SSLContext | None = None
    silent: bool = False
    password: str = "right-password"
    envelopes: list[tuple[str, list[str]]] = field(default_factory=list)
    messages: list[EmailMessage] = field(default_factory=list)
    raw: list[bytes] = field(default_factory=list)
    connections: int = 0
    encrypted: bool = False
    on_refuse: Callable[[], Any] | None = None

    async def talk(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        self.connections += 1
        try:
            await self._talk(reader, writer)
        except (ConnectionError, ssl.SSLError):
            pass
        finally:
            writer.close()

    async def _talk(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        def say(line: str) -> None:
            writer.write(f"{line}\r\n".encode())

        if self.silent:
            await reader.read()
            return
        say("220 ready")
        sender, recipients = "", list[str]()
        while line := (await reader.readline()).decode().strip():
            command = line.split()[0].upper()
            if command == "EHLO":
                offer = "STARTTLS" if self.tls and not self.encrypted else "AUTH PLAIN"
                say("250-local")
                say(f"250 {offer}")
            elif command == "STARTTLS" and self.tls:
                say("220 go ahead")
                await writer.start_tls(self.tls)
                self.encrypted = True
            elif command == "AUTH":
                given = base64.b64decode(line.split()[2]).decode().split("\0")[2]
                say(
                    "235 welcome" if given == self.password else "535 wrong for teacher@example.com"
                )
            elif command == "MAIL":
                sender = line
                say("250 ok")
            elif command == "RCPT":
                recipients.append(line)
                say("250 ok")
            elif command == "DATA":
                say("354 go on")
                data = (await reader.readuntil(b"\r\n.\r\n"))[:-3]
                if self.refuse:
                    self.refuse -= 1
                    if self.on_refuse:
                        await self.on_refuse()
                    say("451 not now, asha.rao@example.com")
                else:
                    self.envelopes.append((sender, recipients))
                    self.raw.append(data)
                    parsed = message_from_bytes(data.replace(b"\r\n", b"\n"), policy=policy.default)
                    assert isinstance(parsed, EmailMessage)
                    self.messages.append(parsed)
                    say("250 taken")
                recipients = []
            elif command == "QUIT":
                say("221 bye")
                return
            else:
                say("250 ok")


@pytest.fixture
async def mail() -> AsyncIterator[MailServer]:
    fake = MailServer()
    server = await asyncio.start_server(fake.talk, "127.0.0.1", 0)
    fake.port = server.sockets[0].getsockname()[1]
    yield fake
    server.close()


@pytest.fixture
def mail_settings(settings: Settings, mail: MailServer) -> Settings:
    return settings.model_copy(
        update={
            "smtp_host": "127.0.0.1",
            "smtp_port": mail.port,
            "smtp_security": "none",
            "mail_from": "website@example.com",
            "admin_url": "https://api.edufex.example/admin",
        }
    )


@pytest.fixture
async def alerts(
    app: FastAPI,
    seeded: AsyncSession,
    mail_settings: Settings,
    monkeypatch: pytest.MonkeyPatch,
) -> Alerts:
    """Alerts switched on: a mail server and an address."""
    monkeypatch.setattr(alerts_module, "RETRY_AFTER", (0, 0))
    await set_address(seeded, TEACHER)
    return use(app, mail_settings, monkeypatch)


def use(app: FastAPI, settings: Settings, monkeypatch: pytest.MonkeyPatch) -> Alerts:
    made = Alerts(settings, app.state.sessions)
    admin = next(route.app for route in app.routes if getattr(route, "name", "") == "admin")  # type: ignore[attr-defined]
    monkeypatch.setitem(app.state._state, "alerts", made)
    monkeypatch.setitem(admin.state._state, "alerts", made)
    return made


async def set_address(session: AsyncSession, address: str | None) -> None:
    await session.execute(text("UPDATE site_settings SET alert_email = :a"), {"a": address})
    await session.commit()


async def statuses(session: AsyncSession) -> list[str]:
    session.expire_all()
    return list(await session.scalars(select(Enquiry.alert_status).order_by(Enquiry.id)))


async def test_alert_is_sent(
    client: AsyncClient, seeded: AsyncSession, mail: MailServer, alerts: Alerts
) -> None:
    data = GOOD | {
        "phone": "+919876543210",
        "course_slug": "market-foundations",
        "message": "Is this for me?\nThanks",
    }
    assert (await client.post(URL, json=data)).status_code == 201
    await alerts.drain()
    assert await statuses(seeded) == ["sent"]
    [message] = mail.messages
    [(sender, recipients)] = mail.envelopes
    assert "<website@example.com>" in sender
    assert [f"<{TEACHER}>" in line for line in recipients] == [True]
    assert message["To"] == TEACHER
    assert message["Reply-To"] == "asha.rao@example.com"
    assert message["Subject"] == "New enquiry from Asha Rao"
    assert message.get_content_type() == "text/plain"
    assert not message.is_multipart()
    body = message.get_content()
    enquiry_id = await seeded.scalar(select(Enquiry.id))
    title = await seeded.scalar(select(Course.title).filter_by(slug="market-foundations"))
    for expected in (
        f"https://api.edufex.example/admin/enquiry/details/{enquiry_id}\n",
        "Name: Asha Rao\n",
        "Email: asha.rao@example.com\n",
        "Phone: +919876543210\n",
        f"Course: {title}\n",
        "> Is this for me?\n> Thanks\n",
    ):
        assert expected in body


async def test_empty_fields_are_named(
    client: AsyncClient, mail: MailServer, alerts: Alerts
) -> None:
    await client.post(URL, json=GOOD)
    await alerts.drain()
    body = mail.messages[0].get_content()
    assert "Phone: not given\nCourse: none chosen\nQuestion: none\n" in body


@pytest.mark.parametrize(("refuse", "status", "tries"), [(2, "sent", 3), (9, "failed", 3)])
async def test_failed_sends_are_tried_twice_more(
    client: AsyncClient,
    seeded: AsyncSession,
    mail: MailServer,
    alerts: Alerts,
    refuse: int,
    status: str,
    tries: int,
) -> None:
    mail.refuse = refuse
    assert (await client.post(URL, json=GOOD)).status_code == 201
    await alerts.drain()
    assert await statuses(seeded) == [status]
    assert mail.connections == tries
    assert len(mail.messages) == (status == "sent")


async def test_off_without_an_address_or_a_server(
    app: FastAPI,
    client: AsyncClient,
    seeded: AsyncSession,
    settings: Settings,
    mail: MailServer,
    alerts: Alerts,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    await set_address(seeded, None)
    assert (await client.post(URL, json=GOOD)).status_code == 201
    await alerts.drain()
    await set_address(seeded, TEACHER)
    without_server = use(app, settings, monkeypatch)
    assert (await client.post(URL, json=GOOD)).status_code == 201
    await without_server.drain()
    assert await statuses(seeded) == ["off", "off"]
    assert mail.connections == 0


async def test_honeypot_and_refused_enquiries_send_nothing(
    client: AsyncClient, seeded: AsyncSession, mail: MailServer, alerts: Alerts
) -> None:
    assert (await client.post(URL, json=GOOD | {"website": "spam"})).status_code == 201
    for bad in ({"consent": False}, {"email": "x"}, {"course_slug": "no-such-course"}):
        assert (await client.post(URL, json=GOOD | bad)).status_code == 422
    await alerts.drain()
    assert await statuses(seeded) == []
    assert mail.connections == 0


@pytest.mark.parametrize(
    "email", ["a@example.com\r\nBcc: evil@example.com", "a@example.com, evil@example.com"]
)
async def test_address_tricks_are_refused_by_the_form(
    client: AsyncClient, mail: MailServer, alerts: Alerts, email: str
) -> None:
    assert (await client.post(URL, json=GOOD | {"email": email})).status_code == 422
    await alerts.drain()
    assert mail.connections == 0


@pytest.mark.parametrize("gap", ["\r\n", "\n", "\r", "\x85", " ", "\x0b", "\x00"])
async def test_stored_text_cannot_add_headers_or_recipients(
    seeded: AsyncSession, mail: MailServer, alerts: Alerts, gap: str
) -> None:
    """Straight into the database, past the checks of the form."""
    evil = f"Asha{gap}Bcc: evil@example.com{gap}{gap}Injected"
    if gap != "\x00":  # PostgreSQL cannot store it
        await seeded.execute(text("UPDATE courses SET title = :t WHERE id = 1"), {"t": evil})
    enquiry = Enquiry(
        name=evil if gap != "\x00" else "Asha\x01Bcc: evil@example.com\x01\x01Injected",
        email="asha@example.com",
        message=f"Hi{gap if gap != chr(0) else ''}\r\n.\r\nMAIL FROM:<evil@example.com>\r\nDATA",
        course_id=1,
        consented_at=datetime.now(UTC),
        alert_status="pending",
    )
    seeded.add(enquiry)
    await seeded.commit()
    await alerts.trigger(enquiry.id)
    await alerts.drain()
    [message] = mail.messages
    [(_, recipients)] = mail.envelopes
    assert len(recipients) == 1 and TEACHER in recipients[0]
    assert sorted(message.keys()) == sorted(
        [
            "From", "To", "Subject", "Date", "Message-ID", "Auto-Submitted", "Reply-To",
            "Content-Type", "Content-Transfer-Encoding", "MIME-Version",
        ]
    )  # fmt: skip
    assert message["Subject"] == "New enquiry from Asha Bcc: evil@example.com Injected"
    assert "> MAIL FROM:<evil@example.com>\n> DATA" in message.get_content()


async def test_a_bad_stored_address_fails_without_sending(
    seeded: AsyncSession, mail: MailServer, alerts: Alerts
) -> None:
    await set_address(seeded, f"{TEACHER}\r\nBcc: evil@example.com")
    seeded.add(Enquiry(**row("pending")))
    await seeded.commit()
    await alerts.trigger(1)
    await alerts.drain()
    assert await statuses(seeded) == ["failed"]
    assert mail.envelopes == []


@pytest.mark.parametrize(
    ("email", "reply_to"),
    [
        ("asha@भारत.com", "asha@xn--h2brj9c.com"),
        ("आशा@example.com", None),
        (f"{'a' * 64}@{'b' * 60}.{'c' * 60}.example.com", "same"),
        ("o'neil+x=?@example.com", "same"),
    ],
)
async def test_unusual_names_and_addresses(
    client: AsyncClient, mail: MailServer, alerts: Alerts, email: str, reply_to: str | None
) -> None:
    name = "ആൻ‍ഡ്രൂ ശർമ്മ"
    assert (await client.post(URL, json=GOOD | {"name": name, "email": email})).status_code == 201
    await alerts.drain()
    [message] = mail.messages
    assert message["Subject"] == f"New enquiry from {name}"
    assert message["Reply-To"] == (email if reply_to == "same" else reply_to)
    body = message.get_content()
    assert f"Name: {name}\nEmail: {email}\n" in body
    assert ("will not reach them" in body) is (reply_to is None)
    assert mail.raw[0].isascii()


async def test_slow_server_does_not_delay_the_answer(
    client: AsyncClient,
    seeded: AsyncSession,
    mail: MailServer,
    alerts: Alerts,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(alerts_module, "STEP_TIMEOUT", 0.7)
    mail.silent = True
    started = time.perf_counter()
    assert (await client.post(URL, json=GOOD)).status_code == 201
    assert time.perf_counter() - started < 0.5
    assert await statuses(seeded) == ["pending"]
    # Other requests still work while the mail server keeps us waiting.
    assert (await client.get("/health")).status_code == 200
    await alerts.drain()
    assert time.perf_counter() - started > 2
    assert await statuses(seeded) == ["failed"]


async def test_enquiry_deleted_while_its_alert_is_pending(
    app: FastAPI,
    admin: AsyncClient,
    seeded: AsyncSession,
    mail: MailServer,
    alerts: Alerts,
    caplog: pytest.LogCaptureFixture,
) -> None:
    async def delete() -> None:
        response = await admin.delete("/admin/enquiry/delete?pks=1")
        assert response.status_code == 200

    mail.refuse, mail.on_refuse = 1, delete
    assert (await admin.post(URL, json=GOOD)).status_code == 201
    await alerts.drain()
    assert mail.connections == 1
    assert mail.messages == []
    assert await statuses(seeded) == []
    assert not [r for r in caplog.records if r.levelno >= logging.ERROR]


def row(alert: str, **change: Any) -> dict[str, Any]:
    values = {"name": "Asha", "email": "asha@example.com", "consented_at": datetime.now(UTC)}
    return values | {"alert_status": alert} | change


async def test_start_continues_recent_alerts_and_gives_up_old_ones(
    app: FastAPI, seeded: AsyncSession, mail: MailServer, alerts: Alerts
) -> None:
    old = datetime.now(UTC) - timedelta(days=2)
    seeded.add_all(
        [Enquiry(**row("pending", created_at=old)), Enquiry(**row("pending"))]
        + [Enquiry(**row(status)) for status in ("off", "sent", "failed")]
    )
    await seeded.commit()
    async with app.router.lifespan_context(app):
        pass  # The app's own alerts are replaced below; this shows that start and stop work.
    assert await statuses(seeded) == ["failed", "failed", "off", "sent", "failed"]

    await seeded.execute(text("UPDATE enquiries SET alert_status = 'pending' WHERE id = 2"))
    await seeded.commit()
    await alerts.resume()
    await alerts.drain()
    assert await statuses(seeded) == ["failed", "sent", "off", "sent", "failed"]
    assert len(mail.messages) == 1


async def test_stop_leaves_waiting_alerts_for_the_next_start(
    client: AsyncClient,
    seeded: AsyncSession,
    mail: MailServer,
    alerts: Alerts,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(alerts_module, "RETRY_AFTER", (60, 60))
    monkeypatch.setattr(alerts_module, "STOP_GRACE", 0.3)
    mail.refuse = 1
    await client.post(URL, json=GOOD)
    started = time.perf_counter()
    await alerts.stop()
    assert time.perf_counter() - started < 2
    assert await statuses(seeded) == ["pending"]
    await alerts.resume()
    await alerts.drain()
    assert await statuses(seeded) == ["sent"]


async def test_nothing_private_reaches_the_logs(
    admin: AsyncClient,
    mail_settings: Settings,
    app: FastAPI,
    mail: MailServer,
    alerts: Alerts,
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
    capfd: pytest.CaptureFixture[str],
) -> None:
    caplog.set_level(logging.DEBUG)
    data = GOOD | {"phone": "9812345670", "message": "my confidential question"}
    mail.refuse = 1
    await admin.post(URL, json=data)
    await alerts.drain()
    # A wrong password, with an answer that quotes the address.
    login = {"smtp_username": "mail-user", "smtp_password": SecretStr("wrong-password")}
    broken = use(app, mail_settings.model_copy(update=login), monkeypatch)
    await admin.post(URL, json=data)
    await broken.drain()
    assert "did not accept the user name" in (await admin.post(TEST_BUTTON)).text
    captured = capfd.readouterr()
    logs = caplog.text + captured.out + captured.err
    assert "SMTPDataError 451" in logs
    assert "SMTPAuthenticationError 535" in logs
    for private in (
        "Asha", "asha.rao", "9812345670", "confidential", TEACHER, "wrong-password", "mail-user",
    ):  # fmt: skip
        assert private not in logs


@pytest.mark.parametrize("security", ["tls", "starttls"])
@pytest.mark.parametrize("trusted", [True, False])
async def test_certificates_are_checked(
    seeded: AsyncSession,
    app: FastAPI,
    mail_settings: Settings,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
    security: str,
    trusted: bool,
) -> None:
    authority = trustme.CA()
    context = ssl.create_default_context(ssl.Purpose.CLIENT_AUTH)
    authority.issue_cert("127.0.0.1").configure_cert(context)
    if trusted:
        authority.cert_pem.write_to_path(tmp_path / "ca.pem")
        monkeypatch.setenv("SSL_CERT_FILE", str(tmp_path / "ca.pem"))
    direct = security == "tls"
    fake = MailServer(tls=context, encrypted=direct)
    server = await asyncio.start_server(fake.talk, "127.0.0.1", 0, ssl=context if direct else None)
    change = {
        "smtp_port": server.sockets[0].getsockname()[1],
        "smtp_security": security,
        "smtp_username": "mail-user",
        "smtp_password": SecretStr(fake.password),
    }
    sender = Alerts(mail_settings.model_copy(update=change), app.state.sessions)
    problem = await sender.send_test(TEACHER)
    server.close()
    assert problem == (
        None if trusted else "A secure connection to the mail server could not be made."
    )
    assert len(fake.messages) == trusted


async def test_no_encryption_means_no_password_and_no_message(
    app: FastAPI, mail_settings: Settings, mail: MailServer
) -> None:
    """A server that does not offer STARTTLS gets nothing."""
    change = {
        "smtp_security": None,
        "smtp_username": "mail-user",
        "smtp_password": SecretStr(mail.password),
    }
    sender = Alerts(mail_settings.model_copy(update=change), app.state.sessions)
    assert await sender.send_test(TEACHER) is not None
    assert mail.messages == []


async def test_address_is_private(
    client: AsyncClient, seeded: AsyncSession, alerts: Alerts
) -> None:
    response = await client.get("/api/v1/profile")
    assert response.status_code == 200
    for public in (response.text, schema_text()):
        assert "alert_" not in public
        assert TEACHER not in public


async def test_admin_address_field_and_test_button(
    admin: AsyncClient, seeded: AsyncSession, mail: MailServer, alerts: Alerts
) -> None:
    page = (await admin.get("/admin/site-settings/edit/1")).text
    assert "Send enquiry alerts to" in page and "Send a test email" in page
    good = await admin.post(TEST_BUTTON)
    assert "The test email was sent" in good.text and TEACHER in good.text
    assert mail.messages[0]["To"] == TEACHER
    mail.refuse = 1
    bad = await admin.post(TEST_BUTTON)
    assert "The test email was not sent" in bad.text
    assert "The mail server refused" in bad.text

    form = {
        "site_name": "EduFex", "tagline": "t", "short_disclaimer": "d",
        "contact_email": "", "contact_phone": "", "save": "Save",
    }  # fmt: skip
    for wrong in ("teacher", "a@example.com, b@example.com"):
        response = await admin.post(
            "/admin/site-settings/edit/1", data=form | {"alert_email": wrong}
        )
        assert response.status_code == 400
        assert "Enter one email address" in response.text
    response = await admin.post("/admin/site-settings/edit/1", data=form | {"alert_email": ""})
    assert response.status_code == 302
    assert await seeded.scalar(text("SELECT alert_email FROM site_settings")) is None
    assert "No test was sent" in (await admin.post(TEST_BUTTON)).text
    assert len(mail.messages) == 1


async def test_test_button_needs_a_login(
    client: AsyncClient, mail: MailServer, alerts: Alerts
) -> None:
    response = await client.post(TEST_BUTTON, headers={"Origin": "http://testserver"})
    assert response.headers["location"].endswith("/admin/login")
    assert (await client.post(TEST_BUTTON)).status_code == 403
    assert mail.connections == 0


async def test_enquiries_page_shows_alert_state(
    app: FastAPI,
    admin: AsyncClient,
    seeded: AsyncSession,
    settings: Settings,
    alerts: Alerts,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    seeded.add_all([Enquiry(**row(status)) for status in ("pending", "sent", "failed", "off")])
    await seeded.commit()
    page = (await admin.get("/admin/enquiry/list")).text
    for label in ("Email alert", ">Sending</td>", ">Sent</td>", 'failed">Not sent</span>'):
        assert label in page
    assert "Email alerts are off" not in page
    assert "Not sent" in (await admin.get("/admin/enquiry/details/3")).text

    await set_address(seeded, None)
    page = (await admin.get("/admin/enquiry/list")).text
    assert "Email alerts are off" in page and "/admin/site-settings/edit/1" in page
    use(app, settings, monkeypatch)
    page = (await admin.get("/admin/enquiry/list")).text
    assert "Email alerts are off" in page and "mail settings" in page


MAIL = {
    "smtp_host": "smtp.example.com",
    "smtp_username": "user",
    "smtp_password": "a secret password",
    "mail_from": "website@example.com",
}
BLANK = dict.fromkeys([*MAIL, "smtp_port", "smtp_security"], "")


def test_production_allows_all_or_no_mail_settings() -> None:
    assert Settings(**PRODUCTION | MAIL).has_mail_server
    assert not Settings(**PRODUCTION | BLANK).has_mail_server


@pytest.mark.parametrize(
    "change",
    [
        *({**BLANK, name: value} for name, value in MAIL.items()),
        *({**MAIL, name: ""} for name in MAIL),
        {"smtp_port": "587"},
        {**MAIL, "smtp_security": "none"},
        {**MAIL, "mail_from": "not an address"},
        {"admin_url": "http://localhost:8000/admin"},
        {"admin_url": "https://api.edufex.example"},
    ],
)
def test_production_refuses_unfinished_mail_settings(change: dict[str, str]) -> None:
    with pytest.raises(ValidationError) as caught:
        Settings(**PRODUCTION | change)
    assert "a secret password" not in str(caught.value)


def test_production_needs_an_admin_address() -> None:
    with pytest.raises(ValidationError, match="ADMIN_URL"):
        Settings(**{k: v for k, v in PRODUCTION.items() if k != "admin_url"})


async def test_failed_alerts_are_announced_until_the_enquiry_is_answered(
    admin: AsyncClient, seeded: AsyncSession
) -> None:
    pages = ("/admin/", "/admin/enquiry/list")
    for state in ("off", "pending", "sent"):
        seeded.add(Enquiry(**row(state)))
    seeded.add(Enquiry(**row("failed", status="closed")))
    await seeded.commit()
    for page in pages:
        assert "not sent.</strong>" not in (await admin.get(page)).text

    seeded.add_all([Enquiry(**row("failed", name=name)) for name in ("First", "Second")])
    await seeded.commit()
    for page in pages:
        text_ = (await admin.get(page)).text
        assert "2 email alerts were not sent." in text_
        assert "status=new&amp;alert_status=failed" in text_
    shown = (await admin.get("/admin/enquiry/list?status=new&alert_status=failed")).text
    assert shown.count("cell-title") == 2

    await admin.post("/admin/enquiry/action/mark-contacted?pks=5")
    assert "1 email alert was not sent." in (await admin.get("/admin/")).text
    await admin.post("/admin/enquiry/action/mark-closed?pks=6")
    for page in pages:
        assert "not sent.</strong>" not in (await admin.get(page)).text
