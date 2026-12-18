from datetime import date, datetime, time
from decimal import Decimal
from typing import Any

from sqlalchemy import (
    CHAR,
    BigInteger,
    CheckConstraint,
    DateTime,
    FetchedValue,
    ForeignKey,
    Identity,
    Index,
    Integer,
    MetaData,
    Numeric,
    SmallInteger,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, declared_attr, mapped_column, relationship

PUBLISHED = "published"

# Fixed choices, shared by the check constraints and the admin dropdowns.
STATUSES = ("draft", PUBLISHED)
MARKETS = ("india", "us", "both")
LEVELS = ("beginner", "intermediate", "all_levels")
DELIVERIES = ("recorded", "live", "recorded_with_live")
LESSON_KINDS = ("video", "exercise", "reading", "live")
SCHEDULE_KINDS = ("preparation", "trading", "review", "live_class", "live_questions")
MILESTONE_KINDS = ("career", "teaching", "record")
CREDENTIAL_KINDS = ("registration", "certificate", "education", "membership")
ENQUIRY_STATUSES = ("new", "contacted", "closed")
ALERT_STATUSES = ("off", "pending", "sent", "failed")
CHART_SOURCES = ("off", "tradingview", "own")
BAR_MARKETS = ("india", "us")
ADJUSTMENTS = ("raw", "splits")
BAR_KINDS = ("sample", "real")
DATA_MODES = BAR_KINDS
PROVIDER_KINDS = ("file_upload", "twelve_data", "massive")


def one_of(column: str, values: tuple[str, ...]) -> CheckConstraint:
    quoted = ", ".join(f"'{value}'" for value in values)
    return CheckConstraint(f"{column} IN ({quoted})", name=column)


class Base(DeclarativeBase):
    metadata = MetaData(
        naming_convention={
            "ix": "ix_%(table_name)s_%(column_0_N_name)s",
            "uq": "uq_%(table_name)s_%(column_0_N_name)s",
            "ck": "ck_%(table_name)s_%(constraint_name)s",
            "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
            "pk": "pk_%(table_name)s",
        }
    )
    type_annotation_map = {str: Text, datetime: DateTime(timezone=True)}


class Content:
    """Columns shared by every content table."""

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    slug: Mapped[str]
    status: Mapped[str] = mapped_column(server_default="draft")
    sort_order: Mapped[int] = mapped_column(Integer, server_default="0")
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    # A database trigger keeps this current.
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), server_onupdate=FetchedValue()
    )


class UniqueSlug(Content):
    """Content whose slug is unique in the whole table."""

    @declared_attr
    def slug(cls) -> Mapped[str]:
        return mapped_column(unique=True)


class Profile(UniqueSlug, Base):
    __tablename__ = "profiles"
    __table_args__ = (
        one_of("status", STATUSES),
        CheckConstraint(
            "(announcement_link_label IS NULL) = (announcement_link_path IS NULL)",
            name="announcement_link",
        ),
        one_of("market_chart_source", CHART_SOURCES),
    )

    name: Mapped[str]
    headline: Mapped[str]
    short_bio: Mapped[str]
    story: Mapped[str]
    vision: Mapped[str]
    mission: Mapped[str]
    years_trading: Mapped[int] = mapped_column(SmallInteger)
    photo_url: Mapped[str | None]
    photo_alt: Mapped[str | None]
    photo_is_placeholder: Mapped[bool] = mapped_column(server_default="false")
    approach: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, server_default="[]")
    markets: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, server_default="[]")
    class_steps: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, server_default="[]")
    announcement_text: Mapped[str | None]
    announcement_link_label: Mapped[str | None]
    announcement_link_path: Mapped[str | None]
    market_chart_source: Mapped[str] = mapped_column(server_default="off")


class SiteSettings(UniqueSlug, Base):
    __tablename__ = "site_settings"
    __table_args__ = (one_of("status", STATUSES),)

    site_name: Mapped[str]
    tagline: Mapped[str]
    short_disclaimer: Mapped[str]
    contact_email: Mapped[str | None]
    contact_phone: Mapped[str | None]
    # Private: where enquiry alerts go. Never returned by the API.
    alert_email: Mapped[str | None]


class ScheduleBlock(UniqueSlug, Base):
    __tablename__ = "schedule_blocks"
    __table_args__ = (
        one_of("status", STATUSES),
        one_of("kind", SCHEDULE_KINDS),
        CheckConstraint(
            "cardinality(weekdays) > 0 AND weekdays <@ ARRAY[1,2,3,4,5,6,7]::smallint[]",
            name="weekdays",
        ),
    )

    kind: Mapped[str]
    label: Mapped[str]
    weekdays: Mapped[list[int]] = mapped_column(ARRAY(SmallInteger))
    start_time: Mapped[time]
    end_time: Mapped[time]
    note: Mapped[str | None]
    is_placeholder: Mapped[bool] = mapped_column(server_default="false")


class Milestone(UniqueSlug, Base):
    __tablename__ = "milestones"
    __table_args__ = (one_of("status", STATUSES), one_of("kind", MILESTONE_KINDS))

    kind: Mapped[str]
    title: Mapped[str]
    body: Mapped[str]
    start_year: Mapped[int | None] = mapped_column(SmallInteger)
    end_year: Mapped[int | None] = mapped_column(SmallInteger)
    evidence_url: Mapped[str | None]
    is_placeholder: Mapped[bool] = mapped_column(server_default="false")


class Credential(UniqueSlug, Base):
    __tablename__ = "credentials"
    __table_args__ = (one_of("status", STATUSES), one_of("kind", CREDENTIAL_KINDS))

    kind: Mapped[str]
    title: Mapped[str]
    issuer: Mapped[str | None]
    identifier: Mapped[str | None]
    issued_on: Mapped[date | None]
    expires_on: Mapped[date | None]
    document_url: Mapped[str | None]
    verify_url: Mapped[str | None]
    is_placeholder: Mapped[bool] = mapped_column(server_default="false")


class Course(UniqueSlug, Base):
    __tablename__ = "courses"
    __table_args__ = (
        one_of("status", STATUSES),
        one_of("market", MARKETS),
        one_of("level", LEVELS),
        one_of("delivery", DELIVERIES),
        CheckConstraint("duration_weeks > 0", name="duration_weeks"),
        CheckConstraint("price_amount >= 0", name="price_amount"),
    )

    title: Mapped[str]
    summary: Mapped[str]
    description: Mapped[str]
    market: Mapped[str]
    level: Mapped[str]
    delivery: Mapped[str]
    duration_weeks: Mapped[int] = mapped_column(SmallInteger)
    format: Mapped[str]
    prerequisites: Mapped[str]
    who_for: Mapped[list[str]] = mapped_column(ARRAY(Text), server_default="{}")
    who_not_for: Mapped[list[str]] = mapped_column(ARRAY(Text), server_default="{}")
    outcomes: Mapped[list[str]] = mapped_column(ARRAY(Text), server_default="{}")
    format_details: Mapped[list[str]] = mapped_column(ARRAY(Text), server_default="{}")
    price_amount: Mapped[int]
    price_currency: Mapped[str] = mapped_column(CHAR(3), server_default="INR")

    modules: Mapped[list["Module"]] = relationship(
        back_populates="course",
        order_by="Module.sort_order, Module.id",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    faqs: Mapped[list["Faq"]] = relationship(
        back_populates="course",
        order_by="Faq.sort_order, Faq.id",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    def __str__(self) -> str:
        return self.title


class Module(Content, Base):
    __tablename__ = "modules"
    __table_args__ = (
        one_of("status", STATUSES),
        # These two also serve as the index on course_id.
        UniqueConstraint("course_id", "slug"),
        UniqueConstraint("course_id", "week_number"),
    )

    course_id: Mapped[int] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"))
    week_number: Mapped[int] = mapped_column(SmallInteger)
    title: Mapped[str]
    summary: Mapped[str]

    # Joined, because the admin dropdowns name a week by its course.
    course: Mapped[Course] = relationship(back_populates="modules", lazy="joined")
    lessons: Mapped[list["Lesson"]] = relationship(
        back_populates="module",
        order_by="Lesson.sort_order, Lesson.id",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    def __str__(self) -> str:
        return f"{self.course.title}, week {self.week_number}: {self.title}"


class Lesson(Content, Base):
    __tablename__ = "lessons"
    __table_args__ = (
        one_of("status", STATUSES),
        one_of("kind", LESSON_KINDS),
        # Also serves as the index on module_id.
        UniqueConstraint("module_id", "slug"),
    )

    module_id: Mapped[int] = mapped_column(ForeignKey("modules.id", ondelete="CASCADE"))
    title: Mapped[str]
    summary: Mapped[str]
    kind: Mapped[str]
    duration_minutes: Mapped[int] = mapped_column(SmallInteger)
    note: Mapped[str | None]

    module: Mapped[Module] = relationship(back_populates="lessons")


class Faq(UniqueSlug, Base):
    __tablename__ = "faqs"
    __table_args__ = (one_of("status", STATUSES),)

    course_id: Mapped[int | None] = mapped_column(
        ForeignKey("courses.id", ondelete="CASCADE"), index=True
    )
    question: Mapped[str]
    answer: Mapped[str]

    course: Mapped[Course | None] = relationship(back_populates="faqs")


class Testimonial(UniqueSlug, Base):
    __tablename__ = "testimonials"
    __table_args__ = (one_of("status", STATUSES),)

    course_id: Mapped[int | None] = mapped_column(
        ForeignKey("courses.id", ondelete="SET NULL"), index=True
    )
    quote: Mapped[str]
    author_name: Mapped[str]

    course: Mapped[Course | None] = relationship()


class Enquiry(Base):
    __tablename__ = "enquiries"
    __table_args__ = (
        one_of("status", ENQUIRY_STATUSES),
        one_of("alert_status", ALERT_STATUSES),
        Index(None, "created_at"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    name: Mapped[str]
    email: Mapped[str]
    phone: Mapped[str | None]
    message: Mapped[str | None]
    course_id: Mapped[int | None] = mapped_column(
        ForeignKey("courses.id", ondelete="SET NULL"), index=True
    )
    status: Mapped[str] = mapped_column(server_default="new")
    alert_status: Mapped[str] = mapped_column(server_default="off")
    consented_at: Mapped[datetime]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    course: Mapped[Course | None] = relationship()


# Every column that can hold the /media/ path of an uploaded file. An old file is
# deleted only when none of these still uses it, so new upload columns belong here.
MEDIA_COLUMNS = (Profile.photo_url, Milestone.evidence_url, Credential.document_url)

CONTENT_TABLES = [
    mapper.local_table.name  # type: ignore[attr-defined]
    for mapper in Base.registry.mappers
    if issubclass(mapper.class_, Content)
]


class MarketBar(Base):
    """One trading day of one company, for our own market chart. Loaded by app.market_import."""

    __tablename__ = "market_bars"
    __table_args__ = (
        one_of("market", BAR_MARKETS),
        one_of("adjustment", ADJUSTMENTS),
        one_of("kind", BAR_KINDS),
        UniqueConstraint("market", "symbol", "kind", "date"),
        CheckConstraint(
            "low > 0 AND low <= open AND low <= close AND high >= open AND high >= close",
            name="prices",
        ),
        CheckConstraint("volume >= 0", name="volume"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    market: Mapped[str]
    symbol: Mapped[str]
    date: Mapped[date]
    open: Mapped[Decimal] = mapped_column(Numeric(14, 4))
    high: Mapped[Decimal] = mapped_column(Numeric(14, 4))
    low: Mapped[Decimal] = mapped_column(Numeric(14, 4))
    close: Mapped[Decimal] = mapped_column(Numeric(14, 4))
    volume: Mapped[int] = mapped_column(BigInteger)
    source: Mapped[str]
    # raw: as traded. splits: adjusted for splits and bonus issues, not dividends.
    # The importer keeps it the same for every bar of a symbol.
    adjustment: Mapped[str] = mapped_column(server_default="splits")
    # sample: invented by the seed. real: from a provider. The API serves one kind at a time.
    kind: Mapped[str] = mapped_column(server_default="real")
    # The credit line of the upload or fetch that stored the bar. Null for sample bars.
    attribution: Mapped[str | None]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), server_onupdate=FetchedValue()
    )


class MarketCompany(Base):
    """A company a visitor can open in the market chart. Edited in the admin."""

    __tablename__ = "market_companies"
    __table_args__ = (
        one_of("market", BAR_MARKETS),
        UniqueConstraint("market", "symbol"),
        CheckConstraint(
            "is_sample = (symbol LIKE 'SAMPLE:%') AND (NOT is_sample OR isin IS NULL)",
            name="sample_symbol",
        ),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    market: Mapped[str]
    symbol: Mapped[str]
    name: Mapped[str]
    isin: Mapped[str | None]
    exchange_label: Mapped[str]
    sort_order: Mapped[int] = mapped_column(Integer, server_default="0")
    active: Mapped[bool] = mapped_column(server_default="true")
    # An invented company for sample prices, with a SAMPLE: symbol and no ISIN.
    is_sample: Mapped[bool] = mapped_column(server_default="false")
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), server_onupdate=FetchedValue()
    )


REAL_NEEDS_LICENCE = (
    "data_mode = 'sample' OR (licence_confirmed AND provider_name IS NOT NULL "
    "AND attribution IS NOT NULL AND licence_reference IS NOT NULL "
    "AND licence_expires_on IS NOT NULL AND (licence_india OR licence_us) "
    "AND licence_confirmed_by IS NOT NULL AND licence_confirmed_at IS NOT NULL)"
)


class MarketDataSettings(Base):
    """One row: sample or real prices, the licence behind real ones, and how they are fetched."""

    __tablename__ = "market_data_settings"
    __table_args__ = (
        one_of("data_mode", DATA_MODES),
        one_of("provider_kind", PROVIDER_KINDS),
        CheckConstraint(
            REAL_NEEDS_LICENCE,
            name="real_needs_licence",
        ),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    data_mode: Mapped[str] = mapped_column(server_default="sample")
    provider_name: Mapped[str | None]
    attribution: Mapped[str | None]
    licence_reference: Mapped[str | None]
    licence_confirmed: Mapped[bool] = mapped_column(server_default="false")
    licence_expires_on: Mapped[date | None]
    licence_india: Mapped[bool] = mapped_column(server_default="false")
    licence_us: Mapped[bool] = mapped_column(server_default="false")
    # Set by the admin when the tick is saved: the admin user and the time.
    licence_confirmed_by: Mapped[str | None]
    licence_confirmed_at: Mapped[datetime | None]
    provider_kind: Mapped[str] = mapped_column(server_default="file_upload")
    # Secret, encrypted with app.key_box. Never returned by the API, shown or logged.
    api_key: Mapped[str | None]
    last_fetch_at: Mapped[datetime | None]
    last_fetch_result: Mapped[str | None]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), server_onupdate=FetchedValue()
    )
