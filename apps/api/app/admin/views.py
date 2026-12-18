import asyncio
import logging
import re
from contextvars import ContextVar
from datetime import UTC, datetime
from typing import Any
from zoneinfo import ZoneInfo

from markupsafe import Markup
from sqladmin import Flash, ModelView, action
from sqladmin.exceptions import ModelValidationError
from sqladmin.filters import ForeignKeyFilter, StaticValuesFilter
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Session
from starlette.datastructures import UploadFile
from starlette.requests import Request
from starlette.responses import RedirectResponse, Response
from wtforms import DateField, PasswordField, SelectField, TimeField

from app import key_box, market_fetch, services
from app.admin.base import STATUS_CHOICES, ContentView, choice_label, entry_title, short
from app.admin.fields import LinesField, RowsField, UploadField, WeekdaysField
from app.alerts import Alerts, ascii_address
from app.market_import import (
    ADJUSTMENT_CHOICES,
    LoadError,
    StoredConflict,
    decode_csv,
    load,
    parse_csv,
)
from app.media import STAND_IN
from app.models import (
    PUBLISHED,
    Course,
    Credential,
    Enquiry,
    Faq,
    Lesson,
    MarketCompany,
    MarketDataSettings,
    Milestone,
    Module,
    Profile,
    ScheduleBlock,
    SiteSettings,
    Testimonial,
)

logger = logging.getLogger("edufex")

DAYS = ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")
INDIA = ZoneInfo("Asia/Kolkata")
PARAGRAPHS = "Leave an empty line between paragraphs."
ONE_PER_LINE = "One point per line."
NO_YEARS = "Do not repeat your years of experience here; the number below is used everywhere."

MARKET_CHOICES = {"india": "India", "us": "US", "both": "India and US"}
LEVEL_CHOICES = {
    "beginner": "Beginner",
    "intermediate": "Intermediate",
    "all_levels": "All levels",
}
DELIVERY_CHOICES = {
    "recorded": "Recorded, at the student's own pace",
    "live": "Live",
    "recorded_with_live": "Recorded, with live sessions",
}
LESSON_CHOICES = {
    "video": "Video",
    "exercise": "Exercise",
    "reading": "Reading",
    "live": "Live session",
}
SCHEDULE_CHOICES = {
    "live_class": "Live class (students can join)",
    "live_questions": "Live questions (students can join)",
    "preparation": "Preparation",
    "trading": "Trading",
    "review": "Review and notes",
}
MILESTONE_CHOICES = {
    "career": "Career",
    "teaching": "Teaching",
    "record": "Record that can be checked",
}
CREDENTIAL_CHOICES = {
    "registration": "Registration",
    "certificate": "Certificate",
    "education": "Education",
    "membership": "Membership",
}
CHART_CHOICES = {
    "off": "Practice chart only",
    "tradingview": "TradingView chart, recent prices (needs legal OK)",
    "own": "Our own chart, prices at least 35 days old",
}
ENQUIRY_CHOICES = {"new": "New", "contacted": "Contacted", "closed": "Closed"}
ALERT_LABELS = {"off": "Off", "pending": "Sending", "sent": "Sent", "failed": "Not sent"}

ANNOUNCEMENT_LIMITS = {"announcement_text": 90, "announcement_link_label": 30}
# "//", a backslash or a space could lead a browser to another site.
SITE_PATH = re.compile(r"(?!.*//)/[^\\\s\x00-\x1f\x7f]*")

NOT_YET = ("Not published yet", "Your entry")
NOT_YET_HELP = (
    "Ticked: the site shows an empty slot instead of this entry. "
    "Not ticked: the entry is real and can be shown."
)

STATUS_FILTER = StaticValuesFilter("status", list(STATUS_CHOICES.items()), title="Status")


class ProfileAdmin(ContentView, model=Profile):
    name = "Profile, photo, announcement, chart"
    name_plural = "Profile, photo, announcement, chart"
    category = "About the teacher"
    icon = "fa-solid fa-user"
    can_create = False
    can_delete = False
    title_field = "name"
    column_list = ["name", "years_trading", "photo_is_placeholder"]
    sections = {
        "Who you are": ["name", "headline", "short_bio", "story", "years_trading"],
        "Photo": ["photo_url", "photo_alt", "photo_is_placeholder"],
        "How you work": ["approach", "markets", "class_steps"],
        "Vision and mission": ["vision", "mission"],
        "Announcement bar": [
            "announcement_text",
            "announcement_link_label",
            "announcement_link_path",
        ],
        "Market chart on Home": ["market_chart_source"],
    }
    labels = {
        "name": "Name",
        "headline": "Practice trade heading",
        "short_bio": "Short introduction",
        "story": "Your story",
        "years_trading": "Years of trading experience",
        "photo_url": "Photo",
        "photo_alt": "Photo description",
        "photo_is_placeholder": 'Show as "Placeholder photo"',
        "approach": "How you trade",
        "markets": "Markets you cover",
        "class_steps": "How a class works",
        "vision": "Vision",
        "mission": "Mission",
        "announcement_text": "Announcement",
        "announcement_link_label": "Link words",
        "announcement_link_path": "Link page",
        "market_chart_source": "What the chart on Home shows",
    }
    help = {
        "headline": "The large sentence above the practice trade on the home page.",
        "short_bio": f"One or two sentences on the home page. {NO_YEARS}",
        "story": f"Shown on the About page. {PARAGRAPHS} {NO_YEARS}",
        "years_trading": "Change it here and the whole site follows.",
        "photo_url": "JPEG, PNG or WebP, up to 5 MB. An upright photo works best.",
        "photo_alt": "Read aloud to people who cannot see the photo, "
        "for example: Rajesh at his desk. Needed for your own photo.",
        "photo_is_placeholder": "Ticked: the site says that this is not your own photo. "
        "Choosing a new photo above unticks it for you.",
        "approach": "Never mention profit, returns or win rates.",
        "announcement_text": "One short line at the top of every page, up to 90 characters. "
        "Leave it empty to hide the bar. State a fact: no profit claims and no false hurry.",
        "announcement_link_label": "The words visitors select, up to 30 characters, "
        "for example: See the courses. Leave both link boxes empty for no link.",
        "announcement_link_path": "The page it opens: the part after the site's name, "
        "for example: /courses or /contact.",
        "market_chart_source": "Practice chart only: invented prices, nothing sent to anyone. "
        "Use this on the live site until your lawyer has answered. "
        "TradingView chart: recent prices shown by TradingView, which receives each visitor's "
        "IP address. Fine for presentations; on the live site only after your lawyer and "
        "TradingView agree. "
        "Our own chart: real daily prices at least 35 days old, from price files you have "
        "loaded. Nothing goes to TradingView. On the live site only once you have a data "
        "licence.",
    }
    choices = {"market_chart_source": CHART_CHOICES}
    long_text = {"short_bio": 3, "story": 12, "vision": 2, "mission": 3}
    numbers = {"years_trading": (0, 80)}
    form_overrides = {
        "approach": RowsField,
        "markets": RowsField,
        "class_steps": RowsField,
        "photo_url": UploadField,
    }
    marks = {"photo_is_placeholder": ("Placeholder photo", "Your photo")}
    form_args = {
        "photo_url": {"unticks": "photo_is_placeholder"},
        "approach": {"parts": {"title": "Title", "body": "Text"}},
        "class_steps": {"parts": {"title": "Title", "body": "Text"}},
        "markets": {
            "parts": {"market": "Market", "title": "Title", "body": "Text"},
            "part_choices": {"market": {"india": "India", "us": "US"}},
        },
    }

    def check(self, data: dict[str, Any]) -> dict[str, str]:
        errors = {}
        if not data["photo_is_placeholder"]:
            if data["photo_url"] == STAND_IN:
                errors["photo_is_placeholder"] = (
                    "The photo is still the stand-in, not you. Upload your own photo first."
                )
            if not data["photo_alt"]:
                errors["photo_alt"] = 'Describe the photo, or keep "Placeholder photo" ticked.'
        return errors | self._check_announcement(data)

    def _check_announcement(self, data: dict[str, Any]) -> dict[str, str]:
        errors = {}
        for name, limit in ANNOUNCEMENT_LIMITS.items():
            value = data[name] or ""
            if len(value) > limit:
                errors[name] = f"This has {len(value)} characters. Shorten it to {limit} or fewer."
            elif re.search(r"[\x00-\x1f\x7f]", value):
                errors[name] = "Keep this on one line."
        label, path = data["announcement_link_label"], data["announcement_link_path"]
        if path and not SITE_PATH.fullmatch(path):
            errors["announcement_link_path"] = (
                "Enter a page of this site, starting with one /, for example: /courses. "
                "Addresses of other sites and spaces do not work here."
            )
        if path and not label:
            errors["announcement_link_label"] = "Add the link words, or empty the link page too."
        if label and not path:
            errors["announcement_link_path"] = "Add the link page, or empty the link words too."
        return errors


class ScheduleAdmin(ContentView, model=ScheduleBlock):
    name = "timetable entry"
    name_plural = "Weekly timetable"
    category = "About the teacher"
    icon = "fa-solid fa-calendar"
    title_field = "label"
    column_list = [
        "label",
        "kind",
        "weekdays",
        "start_time",
        "end_time",
        "is_placeholder",
        "status",
    ]
    column_default_sort = [("sort_order", False), ("start_time", False), ("id", False)]
    column_formatters = {
        "weekdays": lambda row, _: ", ".join(DAYS[day - 1] for day in sorted(row.weekdays)),
        "start_time": lambda row, _: f"{row.start_time:%H:%M}",
        "end_time": lambda row, _: f"{row.end_time:%H:%M}",
    }
    sections = {
        "What": ["label", "kind", "note"],
        "When (Indian time)": ["weekdays", "start_time", "end_time"],
        "On the site": ["is_placeholder", "sort_order", "status"],
    }
    labels = {
        "label": "Name",
        "kind": "Type",
        "note": "Note",
        "weekdays": "Days",
        "start_time": "Starts",
        "end_time": "Ends",
        "is_placeholder": 'Show as "Example hours"',
    }
    marks = {"is_placeholder": ("Example hours", "Your hours")}
    help = {
        "label": "For example: Live questions.",
        "kind": 'Choose one of the two "students can join" types for times you are available live.',
        "weekdays": "Tick the days on which it starts.",
        "end_time": "If it ends after midnight, enter the time on the next day.",
        "is_placeholder": "Ticked: the site marks these as example hours. "
        "Not ticked: the days and times are real.",
    }
    choices = {"kind": SCHEDULE_CHOICES}
    form_overrides = {"weekdays": WeekdaysField, "start_time": TimeField, "end_time": TimeField}
    form_widget_args = {"weekdays": {"class": "weekday-list"}}

    def check(self, data: dict[str, Any]) -> dict[str, str]:
        if data["start_time"] == data["end_time"]:
            return {"end_time": "The end must differ from the start."}
        return {}


class MilestoneAdmin(ContentView, model=Milestone):
    name = "career entry"
    name_plural = "Career and teaching history"
    category = "About the teacher"
    icon = "fa-solid fa-timeline"
    column_list = ["title", "kind", "start_year", "end_year", "is_placeholder", "status"]
    sections = {
        "Entry": ["title", "kind", "body", "start_year", "end_year", "evidence_url"],
        "On the site": ["is_placeholder", "sort_order", "status"],
    }
    labels = {
        "title": "Title",
        "kind": "Type",
        "body": "Description",
        "start_year": "From year",
        "end_year": "To year",
        "evidence_url": "Proof",
        "is_placeholder": 'Show as "Not published yet"',
    }
    help = {
        "body": f"Never mention profit, returns or win rates. {PARAGRAPHS}",
        "end_year": "Leave blank if it continues today.",
        "evidence_url": "A document or page where visitors can check this. "
        "JPEG, PNG, WebP or PDF, up to 5 MB.",
        "is_placeholder": NOT_YET_HELP,
    }
    choices = {"kind": MILESTONE_CHOICES}
    marks = {"is_placeholder": NOT_YET}
    long_text = {"body": 4}
    numbers = {"start_year": (1950, 2100), "end_year": (1950, 2100)}
    form_overrides = {"evidence_url": UploadField}
    form_args = {"evidence_url": {"allow_pdf": True, "allow_link": True}}

    def check(self, data: dict[str, Any]) -> dict[str, str]:
        start, end = data["start_year"], data["end_year"]
        if start and end and end < start:
            return {"end_year": "This is earlier than the first year."}
        return {}


class CredentialAdmin(ContentView, model=Credential):
    name = "certificate or registration"
    name_plural = "Certificates and registrations"
    category = "About the teacher"
    icon = "fa-solid fa-certificate"
    column_list = ["title", "kind", "issuer", "is_placeholder", "status"]
    sections = {
        "Details, exactly as on the document": [
            "title",
            "kind",
            "issuer",
            "identifier",
            "issued_on",
            "expires_on",
        ],
        "Proof": ["document_url", "verify_url"],
        "On the site": ["is_placeholder", "sort_order", "status"],
    }
    labels = {
        "title": "Title",
        "kind": "Type",
        "issuer": "Issued by",
        "identifier": "Number",
        "issued_on": "Issue date",
        "expires_on": "Expiry date",
        "document_url": "Scan or PDF",
        "verify_url": "Page to check it",
        "is_placeholder": 'Show as "Not published yet"',
    }
    help = {
        "expires_on": "Leave blank if it does not expire.",
        "document_url": "JPEG, PNG, WebP or PDF, up to 5 MB. Anyone can open it, "
        "so cover your address, PAN, Aadhaar and other private numbers first.",
        "verify_url": "The issuer's page where visitors can look it up. Starts with https://",
        "is_placeholder": NOT_YET_HELP,
    }
    choices = {"kind": CREDENTIAL_CHOICES}
    marks = {"is_placeholder": NOT_YET}
    links = ["verify_url"]
    form_overrides = {
        "document_url": UploadField,
        "issued_on": DateField,
        "expires_on": DateField,
    }
    form_args = {"document_url": {"allow_pdf": True}}

    def check(self, data: dict[str, Any]) -> dict[str, str]:
        errors = {}
        if data["issued_on"] and data["expires_on"] and data["expires_on"] < data["issued_on"]:
            errors["expires_on"] = "This is earlier than the issue date."
        if not data["is_placeholder"] and not data["issuer"]:
            errors["issuer"] = 'Enter who issued it, or tick "Not published yet".'
        if data["is_placeholder"] and (data["issuer"] or data["identifier"]):
            errors["is_placeholder"] = "You entered real details. Untick this to show them."
        return errors


class CourseAdmin(ContentView, model=Course):
    name = "course"
    name_plural = "Courses"
    category = "Courses"
    icon = "fa-solid fa-book"
    also_removed = "Its weeks, lessons and questions will be removed too."
    column_list = ["title", "market", "level", "price_amount", "status", "sort_order", "modules"]
    non_link_related_fields = ["modules"]
    sections = {
        "Course": ["title", "summary", "description", "prerequisites"],
        "Type": ["market", "level", "delivery", "format", "format_details", "duration_weeks"],
        "Price": ["price_amount"],
        "Who and what": ["who_for", "who_not_for", "outcomes"],
        "On the site": ["sort_order", "status"],
    }
    labels = {
        "title": "Title",
        "summary": "Summary",
        "description": "Description",
        "market": "Market",
        "level": "Level",
        "delivery": "How it is taught",
        "duration_weeks": "Suggested number of weeks",
        "format": "Format in a few words",
        "prerequisites": "What to know first",
        "who_for": "Who it is for",
        "who_not_for": "Who it is not for",
        "outcomes": "What students will be able to do",
        "format_details": "How it runs",
        "price_amount": "Price in rupees",
        "modules": "Weeks and lessons",
    }
    help = {
        "summary": "One or two sentences, shown in the course list.",
        "description": PARAGRAPHS,
        "format": "Shown in the comparison, so keep it short.",
        "who_for": ONE_PER_LINE,
        "who_not_for": ONE_PER_LINE,
        "outcomes": f"{ONE_PER_LINE} Describe skills, never earnings.",
        "format_details": ONE_PER_LINE,
        "price_amount": "Whole rupees, without commas: 4999.",
    }
    choices = {"market": MARKET_CHOICES, "level": LEVEL_CHOICES, "delivery": DELIVERY_CHOICES}
    long_text = {"summary": 2, "description": 8}
    numbers = {"duration_weeks": (1, 104), "price_amount": (0, 10_000_000)}
    form_overrides = {
        "who_for": LinesField,
        "who_not_for": LinesField,
        "outcomes": LinesField,
        "format_details": LinesField,
    }
    form_widget_args = {
        name: {"class": "form-control", "rows": 5}
        for name in ("who_for", "who_not_for", "outcomes", "format_details")
    }

    def __init__(self) -> None:
        type(self).column_formatters = {
            "price_amount": lambda row, _: f"₹{row.price_amount:,}",
            "modules": self._weeks_link,
        }
        super().__init__()

    def _weeks_link(self, row: Any, name: str, request: Request) -> list[Markup]:
        # SQLAdmin shows a list of related rows, so one link stands in for them all.
        url = request.url_for("admin:list", identity="module")
        url = url.include_query_params(course_id=row.id)
        return [Markup('<a href="{}">{} weeks</a>').format(url, len(row.modules))]


class ModuleAdmin(ContentView, model=Module):
    name = "week"
    name_plural = "Weeks"
    category = "Courses"
    icon = "fa-solid fa-layer-group"
    also_removed = "Its lessons will be removed too."
    parent = "course"
    column_list = ["title", "course", "week_number", "status", "lessons"]
    column_default_sort = [("course_id", False), ("week_number", False)]
    column_filters = [ForeignKeyFilter(Module.course_id, Course.title, title="Course")]
    non_link_related_fields = ["course", "lessons"]
    sections = {"Week": ["course", "week_number", "title", "summary", "status"]}
    labels = {
        "course": "Course",
        "week_number": "Week number",
        "title": "Title",
        "summary": "Summary",
        "lessons": "Lessons",
    }
    long_text = {"summary": 3}
    numbers = {"week_number": (1, 104)}

    def __init__(self) -> None:
        type(self).column_formatters = {"lessons": self._lessons_link}
        super().__init__()

    def slug_text(self, data: dict[str, Any]) -> str:
        return f"week-{data['week_number']}"

    async def on_model_change(
        self,
        data: dict[str, Any],
        model: Any,
        is_created: bool,
        request: Request,
        session: Session | AsyncSession | None = None,
    ) -> None:
        await super().on_model_change(data, model, is_created, request, session)
        data["sort_order"] = data["week_number"]

    async def draft_parent(self, model: Any, session: AsyncSession) -> str | None:
        course = await session.get_one(Course, model.course_id)
        return None if course.status == PUBLISHED else "course"

    def _could_not_save(self) -> ModelValidationError:
        return ModelValidationError("This course already has a week with that number.")

    def _lessons_link(self, row: Any, name: str, request: Request) -> list[Markup]:
        url = request.url_for("admin:list", identity="lesson")
        url = url.include_query_params(module_id=row.id)
        return [Markup('<a href="{}">{} lessons</a>').format(url, len(row.lessons))]


class LessonAdmin(ContentView, model=Lesson):
    name = "lesson"
    name_plural = "Lessons"
    category = "Courses"
    icon = "fa-solid fa-list"
    parent = "module"
    column_list = ["title", "module", "kind", "duration_minutes", "status", "sort_order"]
    column_searchable_list = ["title"]
    column_default_sort = [("module_id", False), ("sort_order", False), ("id", False)]
    column_filters = [
        ForeignKeyFilter(Lesson.module_id, Module.title, title="Week"),
        StaticValuesFilter("kind", list(LESSON_CHOICES.items()), title="Type"),
    ]
    non_link_related_fields = ["module"]
    sections = {
        "Lesson": ["module", "title", "summary", "kind", "duration_minutes", "note"],
        "On the site": ["sort_order", "status"],
    }
    labels = {
        "module": "Week",
        "title": "Title",
        "summary": "Summary",
        "kind": "Type",
        "duration_minutes": "Length in minutes",
        "note": "Caution",
    }
    help = {
        "note": "Optional. For facts that change, for example: Rates change. "
        "Confirm the current rule before you act on it.",
    }
    choices = {"kind": LESSON_CHOICES}
    long_text = {"summary": 3, "note": 2}
    numbers = {"duration_minutes": (1, 600)}

    async def draft_parent(self, model: Any, session: AsyncSession) -> str | None:
        week = await session.get_one(Module, model.module_id)
        if week.status != PUBLISHED:
            return "week"
        course = await session.get_one(Course, week.course_id)
        return None if course.status == PUBLISHED else "course"


class FaqAdmin(ContentView, model=Faq):
    name = "question"
    name_plural = "Common questions"
    category = "Courses"
    icon = "fa-solid fa-circle-question"
    title_field = "question"
    column_list = ["question", "course", "status", "sort_order"]
    column_filters = [
        ForeignKeyFilter(Faq.course_id, Course.title, title="Course"),
        STATUS_FILTER,
    ]
    non_link_related_fields = ["course"]
    sections = {
        "Question": ["question", "answer", "course"],
        "On the site": ["sort_order", "status"],
    }
    labels = {"question": "Question", "answer": "Answer", "course": "Course"}
    help = {
        "answer": PARAGRAPHS,
        "course": "Leave empty for a general question on the home page.",
    }
    long_text = {"answer": 6}

    async def draft_parent(self, model: Any, session: AsyncSession) -> str | None:
        course = await session.get(Course, model.course_id) if model.course_id else None
        return "course" if course and course.status != PUBLISHED else None


class TestimonialAdmin(ContentView, model=Testimonial):
    name = "testimonial"
    name_plural = "Testimonials"
    category = "Courses"
    icon = "fa-solid fa-quote-left"
    title_field = "author_name"
    column_list = ["author_name", "course", "status", "sort_order"]
    non_link_related_fields = ["course"]
    sections = {
        "Testimonial": ["quote", "author_name", "course"],
        "On the site": ["sort_order", "status"],
    }
    labels = {"quote": "What they said", "author_name": "Name", "course": "Course"}
    help = {
        "quote": "Only real words from a real student who agreed to be quoted. "
        "Leave out anything about profit or returns.",
        "course": "Leave empty if it is about the teaching in general.",
    }
    long_text = {"quote": 5}


class SiteSettingsAdmin(ContentView, model=SiteSettings):
    name = "Site settings"
    name_plural = "Site settings"
    category = "Website"
    icon = "fa-solid fa-gear"
    can_create = False
    can_delete = False
    title_field = "site_name"
    column_list = ["site_name", "contact_email", "contact_phone"]
    sections = {
        "Site": ["site_name", "tagline", "short_disclaimer"],
        "Contact details": ["contact_email", "contact_phone"],
        "Enquiry alerts": ["alert_email"],
    }
    labels = {
        "site_name": "Site name",
        "tagline": "Tagline",
        "short_disclaimer": "Risk disclaimer",
        "contact_email": "Contact email",
        "contact_phone": "Contact phone",
        "alert_email": "Send enquiry alerts to",
    }
    help = {
        "short_disclaimer": "Shown on every page. Ask a lawyer before you change it.",
        "contact_email": "Shown publicly. Leave blank to hide it.",
        "contact_phone": "Shown publicly. Leave blank to hide it.",
        "alert_email": "Your own email address. You get one email for each new enquiry. It is never shown on the site. Leave blank to turn alerts off.",
    }
    long_text = {"short_disclaimer": 4}
    edit_template = "sqladmin/site_settings_edit.html"

    def check(self, data: dict[str, Any]) -> dict[str, str]:
        if data["alert_email"] and not ascii_address(data["alert_email"]):
            return {"alert_email": "Enter one email address, such as name@example.com."}
        return {}

    async def edit_context(self, request: Request) -> dict[str, Any]:
        return await alert_context(request, self.session_maker)

    @action(
        "send-test-email",
        method="POST",
        include_in_schema=False,
        add_in_list=False,
        add_in_detail=False,
    )
    async def send_test_email(self, request: Request) -> Response:
        context = await alert_context(request, self.session_maker)
        recipient = context["alert_email"]
        problem = None
        if recipient and context["has_mail_server"]:
            alerts: Alerts = request.app.state.alerts
            problem = await alerts.send_test(recipient)
        response: Response = await request.app.state.templates.TemplateResponse(
            request, "sqladmin/test_email.html", context | {"problem": problem}
        )
        return response


async def alert_context(request: Request, session_maker: Any) -> dict[str, Any]:
    async with session_maker() as session:
        settings = (
            await session.execute(select(SiteSettings.id, SiteSettings.alert_email))
        ).first()
    return {
        "has_mail_server": request.app.state.alerts.has_mail_server,
        "settings_id": settings.id if settings else None,
        "alert_email": settings.alert_email if settings else None,
    }


def in_india(moment: datetime) -> str:
    return f"{moment.astimezone(INDIA):%d %b %Y, %H:%M} IST"


def alert_state(status: str) -> str | Markup:
    label = ALERT_LABELS[status]
    return Markup('<span class="failed">{}</span>').format(label) if status == "failed" else label


class EnquiryAdmin(ModelView, model=Enquiry):
    name = "enquiry"
    name_plural = "Enquiries"
    icon = "fa-solid fa-envelope"
    can_create = False
    can_export = False
    page_size = 25
    list_template = "sqladmin/enquiry_list.html"
    details_template = "sqladmin/enquiry_details.html"
    title_field = "name"
    column_list = ["name", "course", "created_at", "status", "alert_status", "email", "phone"]
    wide_only = ["email", "phone"]
    column_details_list = [
        "name",
        "email",
        "phone",
        "course",
        "message",
        "status",
        "created_at",
        "consented_at",
        "alert_status",
    ]
    column_default_sort = [("created_at", True), ("id", True)]
    column_searchable_list = ["name", "email", "phone"]
    column_filters = [
        StaticValuesFilter("status", list(ENQUIRY_CHOICES.items()), title="Status"),
        StaticValuesFilter("alert_status", list(ALERT_LABELS.items()), title="Email alert"),
        ForeignKeyFilter(Enquiry.course_id, Course.title, title="Course"),
    ]
    column_labels = {
        "created_at": "Received",
        "name": "Name",
        "email": "Email",
        "phone": "Phone",
        "course": "Course",
        "message": "Message",
        "status": "Status",
        "consented_at": "Agreed to storage",
        "alert_status": "Email alert",
    }
    column_formatters = {
        "created_at": lambda row, _: in_india(row.created_at),
        "status": choice_label(ENQUIRY_CHOICES),
        "alert_status": lambda row, _: alert_state(row.alert_status),
    }
    column_formatters_detail = {
        "created_at": lambda row, _: in_india(row.created_at),
        "consented_at": lambda row, _: in_india(row.consented_at),
        "status": choice_label(ENQUIRY_CHOICES),
        "alert_status": lambda row, _: alert_state(row.alert_status),
        "email": lambda row, _: Markup('<a href="mailto:{0}">{0}</a>').format(row.email),
    }
    non_link_related_fields = ["course"]
    # Only the status can change. The visitor's own words stay as they were sent.
    form_columns = ["status"]
    form_overrides = {"status": SelectField}
    form_args = {"status": {"choices": list(ENQUIRY_CHOICES.items())}}
    form_widget_args = {"status": {"class": "form-select"}}

    async def list_context(self, request: Request) -> dict[str, Any]:
        return await alert_context(request, self.session_maker)

    def __init__(self) -> None:
        type(self).column_formatters = {**type(self).column_formatters, "name": self._open_link}
        super().__init__()

    def _open_link(self, row: Any, name: str, request: Request) -> Markup:
        url = self._build_url_for("admin:details", request, row)
        return Markup('<a href="{}">{}</a>').format(url, entry_title(row.name))

    @action("mark-contacted", "Mark as contacted", method="POST", include_in_schema=False)
    async def mark_contacted(self, request: Request) -> RedirectResponse:
        return await self._set_status(request, "contacted")

    @action("mark-closed", "Mark as closed", method="POST", include_in_schema=False)
    async def mark_closed(self, request: Request) -> RedirectResponse:
        return await self._set_status(request, "closed")

    async def _set_status(self, request: Request, status: str) -> RedirectResponse:
        ids = [int(pk) for pk in request.query_params.get("pks", "").split(",") if pk.isdigit()]
        async with self.session_maker() as session:
            await session.execute(update(Enquiry).where(Enquiry.id.in_(ids)).values(status=status))
            await session.commit()
        if ids:
            count = "1 enquiry" if len(ids) == 1 else f"{len(ids)} enquiries"
            Flash.success(request, f"Saved. {count} marked as {status}.")
        else:
            Flash.info(request, "Nothing was changed. Tick one or more enquiries first.")
        return RedirectResponse(request.url_for("admin:list", identity=self.identity))

    async def after_model_change(
        self,
        data: dict[str, Any],
        model: Any,
        is_created: bool,
        request: Request,
        session: Session | AsyncSession | None = None,
    ) -> None:
        Flash.success(request, "Saved.")

    async def after_model_delete(
        self, model: Any, request: Request, session: Session | AsyncSession | None = None
    ) -> None:
        Flash.success(request, "Removed the enquiry.")


# Market chart


ISIN = re.compile(r"[A-Z]{2}[A-Z0-9]{9}[0-9]")
SYMBOL = re.compile(r"(BSE|NSE|NASDAQ|NYSE):[A-Z0-9][A-Z0-9_.&-]{0,19}")
EXCHANGE_MARKETS = {"BSE": "india", "NSE": "india", "NASDAQ": "us", "NYSE": "us"}
BAR_MARKET_CHOICES = {"india": "India", "us": "US"}
DATA_MODE_CHOICES = {
    "sample": "Sample prices: invented, and labelled as invented",
    "real": "Real prices: needs a data licence",
}
PROVIDER_CHOICES = {
    "file_upload": "I upload CSV files myself",
    "twelve_data": "Twelve Data (the site fetches prices)",
    "massive": "Massive, formerly Polygon (the site fetches US prices only)",
}
REMOVE_KEY = "REMOVE"
EDITING_SAMPLE: ContextVar[bool] = ContextVar("editing_sample", default=False)
"""True while an invented sample company is saved, so its SAMPLE: symbol passes."""
CSV_LIMIT = 5 * 1024 * 1024


def isin_is_valid(isin: str) -> bool:
    """Format and check digit (ISO 6166)."""
    if not ISIN.fullmatch(isin):
        return False
    digits = "".join(str(int(char, 36)) for char in isin)
    total = 0
    for position, digit in enumerate(reversed(digits)):
        value = int(digit) * (2 if position % 2 else 1)
        total += value - 9 if value > 9 else value
    return total % 10 == 0


class MarketCompanyAdmin(ContentView, model=MarketCompany):
    name = "Chart company"
    name_plural = "Chart companies"
    category = "Market chart"
    icon = "fa-solid fa-building"
    can_delete = False
    has_slug = False
    title_field = "name"
    column_list = ["name", "symbol", "market", "is_sample", "active", "sort_order"]
    column_labels = {"active": "Shown", "is_sample": "Kind"}
    column_searchable_list = ["name", "symbol"]
    sections = {
        "Company": ["name", "market", "symbol", "exchange_label", "isin"],
        "In the list": ["active", "sort_order"],
    }
    labels = {
        "name": "Company name",
        "market": "Market",
        "symbol": "Chart symbol",
        "exchange_label": "Exchange name shown",
        "isin": "ISIN (the company's international code)",
        "active": "Show in the company list",
    }
    help = {
        "name": "As visitors know it, for example Reliance Industries.",
        "symbol": "Exchange, a colon, then the ticker: for example BSE:RELIANCE, "
        "NASDAQ:AAPL or NYSE:KO. It must be the symbol TradingView uses, because the "
        "TradingView chart opens it too. Write & as _, for example BSE:M_M for M&M. "
        "Invented sample companies keep their SAMPLE: symbol.",
        "exchange_label": "Shown next to the name, for example BSE, Nasdaq or NYSE.",
        "isin": "12 characters, for example INE002A01018. It is printed on the exchange's page "
        "for the company. Prices are matched through it, so check it twice. "
        "Leave it empty if you do not know it yet.",
        "active": "Not ticked: the company is hidden from the list and its chart. Its prices "
        "are kept, so you can show it again later. Companies are never deleted.",
    }
    choices = {"market": BAR_MARKET_CHOICES}
    form_args = {"active": {"default": True}}  # noqa: RUF012 - a new company is shown
    edit_template = "sqladmin/market_company_edit.html"
    column_formatters = {  # noqa: RUF012
        "market": choice_label(BAR_MARKET_CHOICES),
        "is_sample": lambda row, name: "Invented (sample prices)" if row.is_sample else "Real",
    }

    async def on_model_change(
        self,
        data: dict[str, Any],
        model: Any,
        is_created: bool,
        request: Request,
        session: Session | AsyncSession | None = None,
    ) -> None:
        for name in ("symbol", "isin"):
            if isinstance(data.get(name), str):
                data[name] = data[name].strip().upper().replace(" ", "")
        sample = not is_created and bool(model.is_sample)
        if sample:
            # An invented company keeps what makes it one.
            data |= {"symbol": model.symbol, "market": model.market, "isin": None}
        token = EDITING_SAMPLE.set(sample)
        try:
            await super().on_model_change(data, model, is_created, request, session)
        finally:
            EDITING_SAMPLE.reset(token)
        if not sample:
            assert isinstance(session, AsyncSession)
            taken = select(MarketCompany.id).where(
                MarketCompany.market == data.get("market"),
                MarketCompany.symbol == data.get("symbol"),
            )
            if not is_created:
                taken = taken.where(MarketCompany.id != model.id)
            if await session.scalar(taken):
                raise ModelValidationError(
                    symbol="Not saved: this symbol is already in the list for this market. "
                    "Open that company instead."
                )

    def check(self, data: dict[str, Any]) -> dict[str, str]:
        errors = {}
        symbol = data.get("symbol") or ""
        if EDITING_SAMPLE.get():
            return {}
        if symbol.startswith("SAMPLE:"):
            errors["symbol"] = (
                "SAMPLE: is kept for the invented sample companies. Use the real exchange, for example BSE:RELIANCE."
            )
        elif symbol and not SYMBOL.fullmatch(symbol):
            errors["symbol"] = (
                "Write it like BSE:RELIANCE or NASDAQ:AAPL: BSE, NSE, NASDAQ or NYSE, a colon, then the ticker."
            )
        elif symbol and EXCHANGE_MARKETS[symbol.split(":")[0]] != data.get("market"):
            errors["symbol"] = (
                "BSE and NSE companies belong to India, NASDAQ and NYSE ones to the US. Change the market or the symbol."
            )
        isin = data.get("isin")
        if isin and not isin_is_valid(isin):
            errors["isin"] = (
                "This is not a valid ISIN: it has 12 characters, like INE002A01018, and the last one is a check digit. Copy it again from the exchange's page."
            )
        elif isin and data.get("market") == "india" and not isin.startswith("IN"):
            errors["isin"] = "Indian ISINs start with IN."
        return errors

    async def _saved_message(self, model: Any, session: AsyncSession) -> tuple[bool, str]:
        title = f'"{short(model.name)}"'
        if model.active:
            return True, f"Saved. {title} is in the chart's company list."
        return False, f"Saved. {title} is hidden from the company list."

    async def edit_context(self, request: Request) -> dict[str, Any]:
        pk = str(request.path_params.get("pk", ""))
        sample = False
        if pk.isdigit():
            async with self.session_maker() as session:
                sample = bool(
                    await session.scalar(
                        select(MarketCompany.is_sample).where(MarketCompany.id == int(pk))
                    )
                )
        return {
            "adjustment_choices": ADJUSTMENT_CHOICES,
            # Shown as fixed: an invented company keeps them (see on_model_change).
            "locked": ("symbol", "market", "isin") if sample else (),
            "locked_note": "Fixed: this is an invented company for sample prices, so its "
            "symbol, market and ISIN cannot change.",
        }

    @action(
        "upload-prices",
        method="POST",
        include_in_schema=False,
        add_in_list=False,
        add_in_detail=False,
    )
    async def upload_prices(self, request: Request) -> Response:
        pk = request.query_params.get("pks", "")
        async with self.session_maker() as session:
            company = await session.get(MarketCompany, int(pk)) if pk.isdigit() else None
            context: dict[str, Any] = {
                # Copied: saving the prices commits, which expires the row.
                "company": {"id": company.id, "name": company.name} if company else None,
                "warnings": [],
                "count": 0,
                "problem": None,
                "conflict": False,
            }
            if company is None:
                context["problem"] = "This company was not found. Open it from the list again."
            else:
                context["problem"] = await self._load_upload(request, session, company, context)
        response: Response = await request.app.state.templates.TemplateResponse(
            request,
            "sqladmin/market_upload.html",
            context,
            status_code=200 if not context["problem"] else 400,
        )
        return response

    async def _load_upload(
        self,
        request: Request,
        session: AsyncSession,
        company: MarketCompany,
        context: dict[str, Any],
    ) -> str | None:
        form = await request.form()
        upload = form.get("file")
        source = str(form.get("source") or "").strip()
        attribution = str(form.get("attribution") or "").strip()
        adjustment = str(form.get("adjustment") or "splits")
        replace = form.get("replace") == "y"
        if not isinstance(upload, UploadFile) or not upload.filename:
            return "Choose a CSV file first."
        if company.is_sample:
            return (
                "This is an invented sample company. Upload real prices on a real company's page."
            )
        if not source:
            return "Fill in where the prices came from."
        if not attribution:
            return "Fill in the credit line the licence asks for."
        if adjustment not in ADJUSTMENT_CHOICES:
            return "Choose how the prices are adjusted."
        content = await upload.read(CSV_LIMIT + 1)
        if len(content) > CSV_LIMIT:
            return "The file is larger than 5 MB. Split it into smaller files."
        name = "The file"
        market, symbol = company.market, company.symbol
        try:
            text = decode_csv(content, name)
            bars = parse_csv(text, name)
            if not bars:
                return "The file has no prices under its first line."
            count, warnings = await load(
                session,
                market,
                symbol,
                source,
                bars,
                adjustment,
                attribution=attribution,
                replace=replace,
            )
        except LoadError as error:
            await session.rollback()
            context["conflict"] = isinstance(error, StoredConflict)
            return f"Nothing was loaded. {str(error).rstrip('.')}."
        context["count"], context["warnings"] = count, warnings
        return None


class MarketDataAdmin(ContentView, model=MarketDataSettings):
    name = "Market data"
    name_plural = "Market data"
    category = "Market chart"
    icon = "fa-solid fa-chart-line"
    can_create = False
    can_delete = False
    has_slug = False
    title_field = "data_mode"
    column_list = ["data_mode", "provider_name", "provider_kind"]
    column_default_sort = [("id", False)]  # noqa: RUF012
    sections = {
        "Which prices our own chart shows": ["data_mode"],
        "The licence for real prices": [
            "provider_name",
            "attribution",
            "licence_reference",
            "licence_expires_on",
            "licence_india",
            "licence_us",
            "licence_confirmed",
        ],
        "How real prices arrive": ["provider_kind", "api_key"],
    }
    labels = {
        "data_mode": "Prices",
        "provider_name": "Data provider",
        "attribution": "Credit line",
        "licence_reference": "Licence reference",
        "licence_expires_on": "Licence ends on",
        "licence_india": "The licence covers Indian prices (BSE or NSE)",
        "licence_us": "The licence covers US prices (NYSE and Nasdaq)",
        "licence_confirmed": "The licence allows showing these prices on this public website",
        "provider_kind": "Where prices come from",
        "api_key": "Provider API key",
    }
    help = {
        "data_mode": "Sample prices: invented, and the chart says so. Real prices: only after "
        'every box under "The licence for real prices" is filled in and ticked. This shows only '
        'when Home is set to "Our own chart" (Profile, Market chart on Home).',
        "licence_expires_on": "The last day of the licence, as written in it. After this day the "
        "site goes back to sample prices by itself. After renewing, enter the new date.",
        "licence_india": "Ticked: Indian companies show real prices. Not ticked: they show "
        "invented sample companies.",
        "licence_us": "Ticked: US companies show real prices. Not ticked: they show invented "
        "sample companies.",
        "provider_name": "The company you have the licence from, for example Twelve Data. "
        "Fetched prices are stored under this name. Not shown on its own: the chart shows "
        "the credit line of the prices it draws.",
        "attribution": "The credit the licence asks for, copied word for word. Prices "
        "fetched from the provider carry it, and it is shown under the chart exactly as "
        "written. CSV uploads carry their own credit line, typed on the company's page.",
        "licence_reference": "Your contract or order number, so you can find the licence again. "
        "Not shown on the site.",
        "licence_confirmed": "Tick only when the licence says, in writing, that you may show the "
        "prices on a public website. Ask your lawyer if you are not sure. Saving it records "
        "your login and the time.",
        "provider_kind": "CSV files: upload them on each company's page under Chart companies. "
        'Twelve Data or Massive: paste the key from your account below, then use "Fetch now".',
        "api_key": "Paste the key from your provider account. It is kept secret: it is never shown "
        "again, here or on the site. Leave empty to keep the saved key. Type REMOVE to delete it.",
    }
    choices = {"data_mode": DATA_MODE_CHOICES, "provider_kind": PROVIDER_CHOICES}
    long_text = {"attribution": 2}
    form_overrides = {"api_key": PasswordField, "licence_expires_on": DateField}  # noqa: RUF012
    column_formatters = {  # noqa: RUF012
        "data_mode": choice_label(DATA_MODE_CHOICES),
        "provider_kind": choice_label(PROVIDER_CHOICES),
    }
    edit_template = "sqladmin/market_data_edit.html"

    async def on_model_change(
        self,
        data: dict[str, Any],
        model: Any,
        is_created: bool,
        request: Request,
        session: Session | AsyncSession | None = None,
    ) -> None:
        key = (data.pop("api_key", None) or "").strip()
        await super().on_model_change(data, model, is_created, request, session)
        if not data.get("licence_confirmed"):
            data |= {"licence_confirmed_by": None, "licence_confirmed_at": None}
        elif not model.licence_confirmed or not model.licence_confirmed_by:
            data |= {
                "licence_confirmed_by": request.app.state.admin_username,
                "licence_confirmed_at": datetime.now(UTC),
            }
        if key == REMOVE_KEY:
            data["api_key"] = None
        elif key:
            data["api_key"] = key_box.encrypt(key, request.app.state.secret_key.get_secret_value())

    def check(self, data: dict[str, Any]) -> dict[str, str]:
        if data.get("data_mode") != "real":
            return {}
        needed = {
            "provider_name": "Fill this in to show real prices.",
            "attribution": "Fill this in to show real prices.",
            "licence_reference": "Fill this in to show real prices.",
        }
        errors = {name: message for name, message in needed.items() if not data.get(name)}
        if not data.get("licence_expires_on"):
            errors["licence_expires_on"] = "Enter the last day of the licence to show real prices."
        if not data.get("licence_india") and not data.get("licence_us"):
            errors["licence_india"] = "Tick the markets the licence covers: India, the US, or both."
        if not data.get("licence_confirmed"):
            errors["licence_confirmed"] = (
                "Tick this to show real prices, once the licence allows it."
            )
        if errors:
            errors["data_mode"] = (
                'Real prices need every box under "The licence for real prices" filled in and the licence ticked. Until then, choose sample prices.'
            )
        return errors

    async def _saved_message(self, model: Any, session: AsyncSession) -> tuple[bool, str]:
        if model.data_mode != "real":
            return True, "Saved. Our own chart shows sample prices."
        notice = licence_notice(model, datetime.now(UTC))
        if notice:
            return False, f"Saved. {notice}"
        return True, "Saved. Our own chart shows real prices."

    async def edit_context(self, request: Request) -> dict[str, Any]:
        async with self.session_maker() as session:
            settings = await session.scalar(
                select(MarketDataSettings).order_by(MarketDataSettings.id)
            )
        task = FETCHES.get("running")
        return {
            "has_key": bool(settings and settings.api_key),
            "last_fetch_at": settings.last_fetch_at.astimezone(INDIA)
            if settings and settings.last_fetch_at
            else None,
            "last_fetch_result": settings.last_fetch_result if settings else None,
            "fetch_refusal": market_fetch.refusal(settings),
            "licence_notice": licence_notice(settings, datetime.now(UTC)),
            "confirmed_by": settings.licence_confirmed_by if settings else None,
            "confirmed_at": settings.licence_confirmed_at.astimezone(INDIA)
            if settings and settings.licence_confirmed_at
            else None,
            "fetch_running": bool(task and not task.done()),
        }

    @action(
        "fetch-now", method="POST", include_in_schema=False, add_in_list=False, add_in_detail=False
    )
    async def fetch_now(self, request: Request) -> Response:
        context = await self.edit_context(request)
        started = False
        if not context["fetch_refusal"] and not context["fetch_running"]:
            secret = request.app.state.secret_key.get_secret_value()
            FETCHES["running"] = asyncio.create_task(run_fetch(self.session_maker, secret))
            started = True
        response: Response = await request.app.state.templates.TemplateResponse(
            request, "sqladmin/market_fetch.html", context | {"started": started}
        )
        return response


def licence_notice(settings: MarketDataSettings | None, now: datetime) -> str | None:
    """Why real mode is set but a market still shows sample prices, market by market."""
    if settings is None or settings.data_mode != "real":
        return None
    notes = []
    for market, name in services.MARKET_NAMES.items():
        expires = settings.licence_expires_on
        if not services.licence_covers(settings, market):
            notes.append(
                f"The licence does not cover {name}, so the chart shows invented sample "
                "companies there."
            )
        elif expires and services.licence_ended(settings, market, now):
            notes.append(
                f"{name[0].upper()}{name[1:]} is back on invented prices: the licence ended on "
                f"{expires.day} {expires:%b %Y}, counted in {name}'s own time. After renewing "
                "it, enter the new end date and save."
            )
    return " ".join(notes) or None


FETCHES: dict[str, "asyncio.Task[None]"] = {}
"""The fetch started from the admin, so a second click does not start another."""


async def run_fetch(sessions: Any, secret: str) -> None:
    try:
        async with sessions() as session:
            await market_fetch.fetch(session, secret=secret)
    except Exception as error:
        logger.error("Market fetch failed: %s", type(error).__name__)


VIEWS = [
    EnquiryAdmin,
    ProfileAdmin,
    ScheduleAdmin,
    CredentialAdmin,
    MilestoneAdmin,
    CourseAdmin,
    ModuleAdmin,
    LessonAdmin,
    FaqAdmin,
    TestimonialAdmin,
    SiteSettingsAdmin,
    MarketCompanyAdmin,
    MarketDataAdmin,
]
