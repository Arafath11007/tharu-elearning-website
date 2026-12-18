"""Inserts the demo content. Never changes or restores a row that already exists."""

import json
import logging
import shutil
from datetime import time
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.media import STAND_IN
from app.models import (
    PUBLISHED,
    Course,
    Credential,
    Faq,
    Lesson,
    Milestone,
    Module,
    Profile,
    ScheduleBlock,
    SiteSettings,
)
from app.seed.courses import COURSES
from app.seed.market import seed_market

logger = logging.getLogger("edufex")

HERE = Path(__file__).parent
PHOTO = STAND_IN.removeprefix("/media/")


async def seed(session: AsyncSession, media_dir: Path, *, only_if_empty: bool = False) -> None:
    """Add each row whose slug is missing.

    Containers start with only_if_empty, so content the teacher deleted does not
    come back on the next restart.
    """
    # Its own rules for what is missing, so an existing site gets it too.
    await seed_market(session)
    if only_if_empty and await session.scalar(select(Profile.id).limit(1)):
        logger.info("Seed skipped: the site already has content")
        return

    copy_photo(media_dir)

    data: dict[str, Any] = json.loads((HERE / "profile.json").read_text(encoding="utf-8"))
    site = data.pop("site")
    del data["testimonials"]
    schedule = [
        {
            **{key: value for key, value in block.items() if key not in ("start", "end")},
            "start_time": time.fromisoformat(block["start"]),
            "end_time": time.fromisoformat(block["end"]),
        }
        for block in data.pop("schedule")
    ]
    milestones, credentials = data.pop("milestones"), data.pop("credentials")
    data["photo_url"] = STAND_IN

    # One row each, whatever its slug.
    if not await session.scalar(select(Profile.id).limit(1)):
        session.add(Profile(status=PUBLISHED, **data))
    if not await session.scalar(select(SiteSettings.id).limit(1)):
        session.add(SiteSettings(slug="site", status=PUBLISHED, **site))
    await add_missing(session, ScheduleBlock, schedule)
    await add_missing(session, Milestone, milestones)
    await add_missing(session, Credential, credentials)
    await add_missing(session, Faq, json.loads((HERE / "faqs.json").read_text(encoding="utf-8")))

    for position, course in enumerate(COURSES, start=1):
        await add_course(session, course, position * 10)
    await session.commit()
    logger.info("Seed finished")


def copy_photo(media_dir: Path) -> None:
    media_dir.mkdir(parents=True, exist_ok=True)
    if not (media_dir / PHOTO).exists():
        shutil.copyfile(HERE / "assets" / PHOTO, media_dir / PHOTO)


async def add_missing(
    session: AsyncSession,
    model: Any,
    rows: list[dict[str, Any]],
    **parent: int,
) -> dict[str, Any]:
    """Insert rows whose slug is not there yet. Returns every row by slug."""
    query = select(model).filter_by(**parent)
    existing = {row.slug: row for row in await session.scalars(query)}
    for position, values in enumerate(rows, start=1):
        if values["slug"] not in existing:
            row = model(**{"status": PUBLISHED, "sort_order": position * 10, **parent, **values})
            session.add(row)
            existing[row.slug] = row
    await session.flush()
    return existing


async def add_course(session: AsyncSession, values: dict[str, Any], position: int) -> None:
    weeks, faqs = values["weeks"], values["faqs"]
    slug = values["slug"]
    fields = {key: value for key, value in values.items() if key not in ("weeks", "faqs")}
    # Adding to a course someone already edited could bring back weeks they removed.
    if await session.scalar(select(Course.id).where(Course.slug == slug)):
        return
    course = Course(status=PUBLISHED, sort_order=position, **fields)
    session.add(course)
    await session.flush()

    for number, (title, summary, lessons) in enumerate(weeks, start=1):
        module = Module(
            course_id=course.id,
            slug=f"week-{number}",
            status=PUBLISHED,
            sort_order=number,
            week_number=number,
            title=title,
            summary=summary,
        )
        session.add(module)
        await session.flush()
        for order, (kind, minutes, lesson_title, lesson_summary, *note) in enumerate(lessons, 1):
            session.add(
                Lesson(
                    module_id=module.id,
                    slug=f"lesson-{order}",
                    status=PUBLISHED,
                    sort_order=order * 10,
                    kind=kind,
                    duration_minutes=minutes,
                    title=lesson_title,
                    summary=lesson_summary,
                    note=note[0] if note else None,
                )
            )
    questions = [
        {"slug": f"{slug}-{number}", "question": question, "answer": answer, "course_id": course.id}
        for number, (question, answer) in enumerate(faqs, start=1)
    ]
    await add_missing(session, Faq, questions)
