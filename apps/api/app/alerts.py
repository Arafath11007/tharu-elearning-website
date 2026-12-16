"""Emails the teacher when an enquiry arrives.

Mail errors can quote addresses, so only their type and number are logged.
"""

import asyncio
import logging
import ssl
from datetime import UTC, datetime, timedelta
from email.headerregistry import Address
from email.message import EmailMessage
from email.utils import format_datetime, make_msgid

import aiosmtplib
from email_validator import EmailNotValidError, validate_email
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app import repositories
from app.config import Settings
from app.models import Enquiry

logger = logging.getLogger("edufex")

RETRY_AFTER = (30, 300)  # seconds: a failed send is tried again twice
RECENT = timedelta(days=1)
STEP_TIMEOUT = 10  # seconds for one answer from the mail server
SEND_TIMEOUT = 30  # seconds for a whole send
STOP_GRACE = 3  # seconds for a send that is under way when the API stops


def ascii_address(address: str) -> str | None:
    """The address as mail servers everywhere accept it, or None when it has no such form."""
    try:
        return validate_email(address, check_deliverability=False).ascii_email
    except EmailNotValidError:
        return None


def one_line(text: str) -> str:
    """Keeps untrusted text inside its header or line."""
    # Indian scripts need the two invisible joiners.
    kept = (c if c.isprintable() or c in "\u200c\u200d" else " " for c in text)
    return " ".join("".join(kept).split())


def alert_text(enquiry: Enquiry, admin_url: str, can_reply: bool) -> str:
    """Our own link comes before anything the visitor wrote, and their question is quoted."""
    question = [f"> {one_line(line)}" for line in (enquiry.message or "").splitlines()]
    reply = (
        "Reply to this email to write to them."
        if can_reply
        else "To answer, write to their address below. Replying to this email will not reach them."
    )
    return "\n".join(
        [
            "Someone sent an enquiry on your website.",
            reply,
            "",
            f"Open it in the admin: {admin_url}/enquiry/details/{enquiry.id}",
            "",
            "What they sent:",
            "",
            f"Name: {one_line(enquiry.name)}",
            f"Email: {one_line(enquiry.email)}",
            f"Phone: {one_line(enquiry.phone or 'not given')}",
            f"Course: {one_line(enquiry.course.title) if enquiry.course else 'none chosen'}",
            "Question:" if question else "Question: none",
            *question,
            "",
        ]
    )


def describe(error: Exception) -> str:
    """For the logs: the type, and the mail server's number when there is one."""
    code = getattr(error, "code", None)
    return f"{type(error).__name__} {code}" if isinstance(code, int) else type(error).__name__


def explain(error: Exception) -> str:
    """For the teacher."""
    match error:
        case aiosmtplib.SMTPAuthenticationError():
            return "The mail server did not accept the user name or password."
        case aiosmtplib.SMTPRecipientsRefused():
            return "The mail server did not accept the address the alerts go to."
        case aiosmtplib.SMTPSenderRefused():
            return "The mail server did not accept the address the alerts come from."
        case _ if isinstance(error, ssl.SSLError) or isinstance(error.__cause__, ssl.SSLError):
            return "A secure connection to the mail server could not be made."
        case OSError():  # includes timeouts and lost connections
            return "The mail server did not answer."
        case _:
            return "The mail server refused the message or the connection settings."


class Alerts:
    def __init__(self, settings: Settings, sessions: async_sessionmaker[AsyncSession]) -> None:
        self._settings = settings
        self._sessions = sessions
        self._tasks: set[asyncio.Task[None]] = set()
        self._one_at_a_time = asyncio.Lock()

    @property
    def has_mail_server(self) -> bool:
        return self._settings.has_mail_server

    async def trigger(self, enquiry_id: int) -> None:
        """Starts the alert and returns at once."""
        task = asyncio.create_task(self._alert(enquiry_id))
        self._tasks.add(task)
        task.add_done_callback(self._tasks.discard)

    async def drain(self) -> None:
        await asyncio.gather(*self._tasks)

    async def resume(self) -> None:
        """On start: send alerts that a stop interrupted, and give up on old ones."""
        now = datetime.now(UTC)
        try:
            async with self._sessions() as session:
                before = now - RECENT if self.has_mail_server else now
                await repositories.give_up_old_alerts(session, before)
                waiting = await repositories.pending_alerts(session)
        except Exception as error:
            # Alerts must never keep the API from starting.
            logger.error("Could not resume enquiry alerts: %s", describe(error))
            return
        for enquiry_id in waiting:
            await self.trigger(enquiry_id)

    async def stop(self) -> None:
        """Interrupted alerts stay pending, and resume() finds them on the next start."""
        if not self._tasks:
            return
        _, unfinished = await asyncio.wait(self._tasks, timeout=STOP_GRACE)
        for task in unfinished:
            task.cancel()
        await asyncio.gather(*unfinished, return_exceptions=True)

    async def send_test(self, recipient: str) -> str | None:
        """Returns what went wrong in plain words, or None when the mail server took it."""
        text = "This is a test from your website.\n\nEnquiry alerts will arrive at this address.\n"
        try:
            await self._send(self._message(recipient, "Test: enquiry alerts work", text))
        except Exception as error:
            logger.warning("Test alert failed: %s", describe(error))
            return explain(error)
        return None

    async def _alert(self, enquiry_id: int) -> None:
        try:
            for wait in (0, *RETRY_AFTER):
                await asyncio.sleep(wait)
                if await self._attempt(enquiry_id):
                    return
            await self._settle(enquiry_id, "failed")
        except Exception as error:
            # Only the database is left to fail here. The next start tries again.
            logger.error("Enquiry alert %s stopped: %s", enquiry_id, describe(error))

    async def _attempt(self, enquiry_id: int) -> bool:
        """True when nothing is left to do. Reads the enquiry again each time, so that one
        deleted in the meantime is never sent."""
        async with self._one_at_a_time:
            async with self._sessions() as session:
                enquiry = await repositories.enquiry_to_alert(session, enquiry_id)
                recipient = await repositories.alert_email(session)
            if enquiry is None:
                return True
            if not recipient or not self.has_mail_server:
                await self._settle(enquiry_id, "failed")
                return True
            try:
                await self._send(self._alert_message(recipient, enquiry))
            except Exception as error:
                logger.warning("Enquiry alert %s failed: %s", enquiry_id, describe(error))
                return False
            await self._settle(enquiry_id, "sent")
            logger.info("Enquiry alert %s sent", enquiry_id)
            return True

    async def _settle(self, enquiry_id: int, status: str) -> None:
        async with self._sessions() as session:
            await repositories.set_alert_status(session, enquiry_id, status)

    def _alert_message(self, recipient: str, enquiry: Enquiry) -> EmailMessage:
        visitor = ascii_address(enquiry.email)
        text = alert_text(enquiry, self._settings.admin_url, can_reply=visitor is not None)
        message = self._message(recipient, f"New enquiry from {one_line(enquiry.name)}", text)
        if visitor:
            message["Reply-To"] = Address(addr_spec=visitor)
        return message

    def _message(self, recipient: str, subject: str, text: str) -> EmailMessage:
        address = ascii_address(recipient)
        if address is None or self._settings.mail_from is None:
            raise ValueError("No usable address")
        sender = Address("EduFex website", addr_spec=self._settings.mail_from)
        # EmailMessage refuses line breaks in headers, whatever was missed before.
        message = EmailMessage()
        message["From"] = sender
        message["To"] = Address(addr_spec=address)
        message["Subject"] = subject
        message["Date"] = format_datetime(datetime.now(UTC))
        message["Message-ID"] = make_msgid(domain=sender.domain)
        # Keeps "out of office" answers from going to the visitor.
        message["Auto-Submitted"] = "auto-generated"
        message.set_content(text, cte="quoted-printable")
        return message

    async def _send(self, message: EmailMessage) -> None:
        settings = self._settings
        security = settings.smtp_security or "starttls"
        password = settings.smtp_password
        async with asyncio.timeout(SEND_TIMEOUT):
            # Certificates are checked against the system's authorities.
            await aiosmtplib.send(
                message,
                sender=message["From"].addresses[0].addr_spec,
                recipients=[message["To"].addresses[0].addr_spec],
                hostname=settings.smtp_host,
                port=settings.smtp_port,
                username=settings.smtp_username,
                password=password.get_secret_value() if password else None,
                use_tls=security == "tls",
                start_tls=security == "starttls",
                validate_certs=True,
                timeout=STEP_TIMEOUT,
            )
