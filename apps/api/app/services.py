from datetime import UTC, date, datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from sqlalchemy.ext.asyncio import AsyncSession

from app import repositories
from app.errors import InvalidFieldError, NotFoundError
from app.models import (
    Credential,
    Enquiry,
    MarketDataSettings,
    Milestone,
    Profile,
    ScheduleBlock,
    SiteSettings,
)
from app.schemas import (
    AnnouncementOut,
    BarOut,
    CompanyList,
    CompanyOut,
    CourseDetail,
    CourseList,
    CourseSummary,
    CredentialOut,
    EnquiryIn,
    FaqList,
    FaqOut,
    MarketBars,
    MilestoneOut,
    ModuleOut,
    ProfileOut,
    ScheduleBlockOut,
    SiteOut,
    TestimonialOut,
)


def columns(row: Any) -> dict[str, Any]:
    return {column.key: getattr(row, column.key) for column in row.__table__.columns}


async def get_profile(session: AsyncSession) -> ProfileOut:
    profiles = await repositories.published_rows(session, Profile)
    settings = await repositories.published_rows(session, SiteSettings)
    if not profiles or not settings:
        raise NotFoundError

    schedule = [
        ScheduleBlockOut(
            slug=block.slug,
            kind=block.kind,
            label=block.label,
            weekdays=sorted(block.weekdays),
            start=f"{block.start_time:%H:%M}",
            end=f"{block.end_time:%H:%M}",
            note=block.note,
            is_placeholder=block.is_placeholder,
        )
        for block in await repositories.published_rows(session, ScheduleBlock)
    ]
    testimonials = [
        TestimonialOut(
            quote=item.quote,
            author_name=item.author_name,
            course_title=item.course.title if item.course else None,
        )
        for item in await repositories.published_testimonials(session)
    ]
    milestones = await repositories.published_rows(session, Milestone)
    credentials = await repositories.published_rows(session, Credential)
    profile = profiles[0]
    announcement = None
    if profile.announcement_text:
        announcement = AnnouncementOut(
            text=profile.announcement_text,
            link_label=profile.announcement_link_label,
            link_path=profile.announcement_link_path,
        )
    return ProfileOut.model_validate(
        columns(profile)
        | {
            "schedule": schedule,
            "milestones": [MilestoneOut.model_validate(row) for row in milestones],
            "credentials": [CredentialOut.model_validate(row) for row in credentials],
            "testimonials": testimonials,
            "announcement": announcement,
            "site": SiteOut.model_validate(settings[0]),
        }
    )


async def list_courses(session: AsyncSession, market: str | None, level: str | None) -> CourseList:
    rows = await repositories.published_courses(session, market, level)
    return CourseList(
        items=[
            CourseSummary.model_validate(
                columns(course) | {"lesson_count": lessons, "total_minutes": minutes}
            )
            for course, lessons, minutes in rows
        ]
    )


async def get_course(session: AsyncSession, slug: str) -> CourseDetail:
    # PostgreSQL text cannot hold a NUL character, so no slug has one.
    course = None if "\x00" in slug else await repositories.published_course(session, slug)
    if course is None:
        raise NotFoundError
    lessons = [lesson for module in course.modules for lesson in module.lessons]
    return CourseDetail.model_validate(
        columns(course)
        | {
            "lesson_count": len(lessons),
            "total_minutes": sum(lesson.duration_minutes for lesson in lessons),
            "modules": [ModuleOut.model_validate(module) for module in course.modules],
            "faqs": [FaqOut.model_validate(faq) for faq in course.faqs],
        }
    )


async def list_general_faqs(session: AsyncSession) -> FaqList:
    faqs = await repositories.published_general_faqs(session)
    return FaqList(items=[FaqOut.model_validate(faq) for faq in faqs])


async def receive_enquiry(
    session: AsyncSession, data: EnquiryIn, has_mail_server: bool
) -> int | None:
    """Stores the enquiry. Returns its id when an alert has to be sent."""
    if data.website:
        return None
    course_id = None
    if data.course_slug:
        course_id = await repositories.published_course_id(session, data.course_slug)
        if course_id is None:
            raise InvalidFieldError("course_slug")
    alert = has_mail_server and bool(await repositories.alert_email(session))
    enquiry = Enquiry(
        name=data.name,
        email=data.email,
        phone=data.phone,
        message=data.message,
        course_id=course_id,
        consented_at=datetime.now(UTC),
        alert_status="pending" if alert else "off",
    )
    await repositories.add_enquiry(session, enquiry)
    return enquiry.id if alert else None


# Our own chart never shows prices from the last 30 days (brief, section 14). Five days
# more than that, so a stricter reading of "thirty days" is covered (docs/decisions.md).
BAR_AGE = timedelta(days=35)
MAX_BARS = 500
MARKET_ZONES = {"india": ZoneInfo("Asia/Kolkata"), "us": ZoneInfo("America/New_York")}
CURRENCIES = {"india": "INR", "us": "USD"}


def latest_bar_date(market: str, now: datetime) -> date:
    """The newest trading day that may be shown: today in the market's zone, minus BAR_AGE."""
    return now.astimezone(MARKET_ZONES[market]).date() - BAR_AGE


MARKET_NAMES = {"india": "India", "us": "the US"}


def licence_covers(settings: MarketDataSettings, market: str) -> bool:
    return bool(settings.licence_india if market == "india" else settings.licence_us)


def licence_ended(settings: MarketDataSettings, market: str, now: datetime) -> bool:
    """The one rule for the end date: its last day counts in the market's own time zone."""
    today = now.astimezone(MARKET_ZONES[market]).date()
    return settings.licence_expires_on is None or settings.licence_expires_on < today


def served_kind(settings: MarketDataSettings | None, market: str, now: datetime) -> str:
    """real only with real mode, a confirmed licence that has not ended and covers the market."""
    if settings is None or settings.data_mode != "real" or not settings.licence_confirmed:
        return "sample"
    if not licence_covers(settings, market) or licence_ended(settings, market, now):
        return "sample"
    return "real"


async def get_market_bars(
    session: AsyncSession, market: str, symbol: str, now: datetime | None = None
) -> MarketBars:
    now = now or datetime.now(UTC)
    settings = await repositories.market_data_settings(session)
    kind = served_kind(settings, market, now)
    if not await repositories.active_company_exists(session, market, symbol, kind == "sample"):
        raise NotFoundError
    until = latest_bar_date(market, now)
    rows = await repositories.market_bars(session, market, symbol, kind, until, MAX_BARS)
    last = rows[-1] if rows else None
    return MarketBars(
        market=market,
        symbol=symbol,
        currency=CURRENCIES[market],
        kind=kind,
        provider_name=settings.provider_name if kind == "real" and settings else None,
        attribution=last.attribution if last and kind == "real" else None,
        source=last.source if last else None,
        adjustment=last.adjustment if last else None,
        last_date=last.date if last else None,
        bars=[BarOut.model_validate(row) for row in rows],
    )


async def list_market_companies(
    session: AsyncSession, market: str | None, kind: str | None, now: datetime | None = None
) -> CompanyList:
    settings = await repositories.market_data_settings(session)
    now = now or datetime.now(UTC)
    wanted = {name: kind or served_kind(settings, name, now) for name in CURRENCIES}
    rows = await repositories.active_companies(session, market)
    return CompanyList(
        items=[
            CompanyOut(
                market=row.market,
                symbol=row.symbol,
                name=row.name,
                exchange=row.exchange_label,
                kind="sample" if row.is_sample else "real",
            )
            for row in rows
            if row.is_sample == (wanted[row.market] == "sample")
        ]
    )
