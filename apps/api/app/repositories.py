from collections.abc import Sequence

from sqlalchemy import Result, Row, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import contains_eager, lazyload, selectinload

from app.models import (
    PUBLISHED,
    Course,
    Credential,
    Enquiry,
    Faq,
    Lesson,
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


async def database_answers(session: AsyncSession) -> None:
    await session.execute(select(1))
