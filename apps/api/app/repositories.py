from collections.abc import Sequence
from datetime import date, datetime

from sqlalchemy import Result, Row, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import contains_eager, joinedload, lazyload, selectinload

from app.models import (
    PUBLISHED,
    Course,
    Credential,
    Enquiry,
    Faq,
    Lesson,
    MarketBar,
    MarketCompany,
    MarketDataSettings,
    Milestone,
    Module,
    Profile,
    ScheduleBlock,
    SiteSettings,
    Testimonial,
)


async def published_rows[T: (Profile, SiteSettings, ScheduleBlock, Milestone, Credential)](
    session: AsyncSession, model: type[T]
) -> Sequence[T]:
    query = select(model).where(model.status == PUBLISHED).order_by(model.sort_order, model.id)
    return (await session.scalars(query)).all()


async def published_testimonials(session: AsyncSession) -> Sequence[Testimonial]:
    """Each with its course, which is left empty when that course is a draft."""
    query = (
        select(Testimonial)
        .outerjoin(Testimonial.course.and_(Course.status == PUBLISHED))
        .options(contains_eager(Testimonial.course))
        .where(Testimonial.status == PUBLISHED)
        .order_by(Testimonial.sort_order, Testimonial.id)
    )
    return (await session.scalars(query)).all()


async def published_courses(
    session: AsyncSession, market: str | None, level: str | None
) -> Sequence[Row[Course, int, int]]:
    """Rows of (course, lesson count, total minutes), counting published lessons only."""
    totals = (
        select(
            Module.course_id,
            func.count(Lesson.id).label("lessons"),
            func.sum(Lesson.duration_minutes).label("minutes"),
        )
        .join(Lesson, Lesson.module_id == Module.id)
        .where(Module.status == PUBLISHED, Lesson.status == PUBLISHED)
        .group_by(Module.course_id)
        .subquery()
    )
    query = (
        select(Course, func.coalesce(totals.c.lessons, 0), func.coalesce(totals.c.minutes, 0))
        .outerjoin(totals, totals.c.course_id == Course.id)
        .where(Course.status == PUBLISHED)
        .order_by(Course.sort_order, Course.id)
    )
    if market:
        query = query.where(Course.market.in_([market, "both"]))
    if level:
        query = query.where(Course.level.in_([level, "all_levels"]))
    result: Result[Course, int, int] = await session.execute(query)
    return result.all()


async def published_course(session: AsyncSession, slug: str) -> Course | None:
    modules = selectinload(Course.modules.and_(Module.status == PUBLISHED))
    query = (
        select(Course)
        .where(Course.slug == slug, Course.status == PUBLISHED)
        .options(
            modules.options(
                lazyload(Module.course),
                selectinload(Module.lessons.and_(Lesson.status == PUBLISHED)),
            ),
            selectinload(Course.faqs.and_(Faq.status == PUBLISHED)),
        )
    )
    return (await session.scalars(query)).one_or_none()


async def published_course_id(session: AsyncSession, slug: str) -> int | None:
    query = select(Course.id).where(Course.slug == slug, Course.status == PUBLISHED)
    return (await session.scalars(query)).one_or_none()


async def published_general_faqs(session: AsyncSession) -> Sequence[Faq]:
    query = (
        select(Faq)
        .where(Faq.status == PUBLISHED, Faq.course_id.is_(None))
        .order_by(Faq.sort_order, Faq.id)
    )
    return (await session.scalars(query)).all()


async def add_enquiry(session: AsyncSession, enquiry: Enquiry) -> None:
    session.add(enquiry)
    await session.commit()


async def alert_email(session: AsyncSession) -> str | None:
    query = select(SiteSettings.alert_email).order_by(SiteSettings.sort_order, SiteSettings.id)
    return await session.scalar(query.limit(1))


async def enquiry_to_alert(session: AsyncSession, enquiry_id: int) -> Enquiry | None:
    """With its course. None when it was deleted or its alert is already settled."""
    query = (
        select(Enquiry)
        .where(Enquiry.id == enquiry_id, Enquiry.alert_status == "pending")
        .options(joinedload(Enquiry.course))
    )
    return (await session.scalars(query)).one_or_none()


async def set_alert_status(session: AsyncSession, enquiry_id: int, status: str) -> None:
    """Does nothing when the enquiry was deleted in the meantime."""
    await session.execute(
        update(Enquiry).where(Enquiry.id == enquiry_id).values(alert_status=status)
    )
    await session.commit()


async def give_up_old_alerts(session: AsyncSession, before: datetime) -> None:
    await session.execute(
        update(Enquiry)
        .where(Enquiry.alert_status == "pending", Enquiry.created_at < before)
        .values(alert_status="failed")
    )
    await session.commit()


async def pending_alerts(session: AsyncSession) -> Sequence[int]:
    query = select(Enquiry.id).where(Enquiry.alert_status == "pending").order_by(Enquiry.id)
    return (await session.scalars(query)).all()


async def market_bars(
    session: AsyncSession, market: str, symbol: str, kind: str, until: date, limit: int
) -> list[MarketBar]:
    """The latest bars of one kind up to and including until, oldest first."""
    query = (
        select(MarketBar)
        .where(
            MarketBar.market == market,
            MarketBar.symbol == symbol,
            MarketBar.kind == kind,
            MarketBar.date <= until,
        )
        .order_by(MarketBar.date.desc())
        .limit(limit)
    )
    return list(reversed((await session.scalars(query)).all()))


async def active_company_exists(
    session: AsyncSession, market: str, symbol: str, is_sample: bool
) -> bool:
    query = select(MarketCompany.id).where(
        MarketCompany.market == market,
        MarketCompany.symbol == symbol,
        MarketCompany.active,
        MarketCompany.is_sample.is_(is_sample),
    )
    return await session.scalar(query) is not None


async def active_companies(session: AsyncSession, market: str | None) -> Sequence[MarketCompany]:
    query = select(MarketCompany).where(MarketCompany.active)
    if market:
        query = query.where(MarketCompany.market == market)
    # "india" sorts before "us".
    query = query.order_by(MarketCompany.market, MarketCompany.sort_order, MarketCompany.name)
    return (await session.scalars(query)).all()


async def market_data_settings(session: AsyncSession) -> MarketDataSettings | None:
    query = select(MarketDataSettings).order_by(MarketDataSettings.id).limit(1)
    return await session.scalar(query)


async def database_answers(session: AsyncSession) -> None:
    await session.execute(select(1))
