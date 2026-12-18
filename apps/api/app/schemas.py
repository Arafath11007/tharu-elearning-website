from datetime import date
from typing import Annotated, Any, Literal, Self, cast

from pydantic import (
    BaseModel,
    BeforeValidator,
    ConfigDict,
    EmailStr,
    Field,
    ModelWrapValidatorHandler,
    StringConstraints,
    model_validator,
)

Market = Literal["india", "us", "both"]
Level = Literal["beginner", "intermediate", "all_levels"]
Delivery = Literal["recorded", "live", "recorded_with_live"]
MarketFilter = Literal["india", "us"]
LevelFilter = Literal["beginner", "intermediate"]
ChartSource = Literal["off", "tradingview", "own"]
Currency = Literal["INR", "USD"]
Adjustment = Literal["raw", "splits"]
BarKind = Literal["sample", "real"]
ClockTime = Annotated[str, StringConstraints(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")]


class Out(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# Profile


class TitledText(Out):
    title: str
    body: str


class MarketText(TitledText):
    market: MarketFilter


class ScheduleBlockOut(Out):
    slug: str
    kind: Literal["preparation", "trading", "review", "live_class", "live_questions"]
    label: str
    weekdays: list[Annotated[int, Field(ge=1, le=7)]] = Field(
        description="1 for Monday to 7 for Sunday, the day the block starts."
    )
    start: ClockTime = Field(description="24-hour IST.")
    end: ClockTime = Field(description="24-hour IST. Earlier than start means the next day.")
    note: str | None
    is_placeholder: bool


class MilestoneOut(Out):
    slug: str
    kind: Literal["career", "teaching", "record"]
    title: str
    body: str
    start_year: int | None
    end_year: int | None
    evidence_url: str | None
    is_placeholder: bool


class CredentialOut(Out):
    slug: str
    kind: Literal["registration", "certificate", "education", "membership"]
    title: str
    issuer: str | None
    identifier: str | None
    issued_on: date | None
    expires_on: date | None
    document_url: str | None
    verify_url: str | None
    is_placeholder: bool


class TestimonialOut(Out):
    quote: str
    author_name: str
    course_title: str | None


class AnnouncementOut(Out):
    text: str = Field(description="Plain text, up to 90 characters.")
    link_label: str | None = Field(description="Up to 30 characters. Null without a link.")
    link_path: str | None = Field(description="A page on this site, such as /courses.")


class SiteOut(Out):
    site_name: str
    tagline: str
    contact_email: str | None
    contact_phone: str | None
    short_disclaimer: str


class ProfileOut(Out):
    slug: str
    name: str
    headline: str
    short_bio: str
    story: str
    vision: str
    mission: str
    years_trading: int
    photo_url: str | None = Field(description="An absolute URL or a path starting /media/.")
    photo_alt: str | None
    photo_is_placeholder: bool
    approach: list[TitledText]
    markets: list[MarketText]
    class_steps: list[TitledText]
    schedule: list[ScheduleBlockOut]
    milestones: list[MilestoneOut]
    credentials: list[CredentialOut]
    testimonials: list[TestimonialOut]
    announcement: AnnouncementOut | None = Field(description="Null when there is no bar to show.")
    market_chart_source: ChartSource = Field(
        description="What Home shows: off is the practice chart, tradingview the TradingView "
        "chart, own our chart from /market/bars."
    )
    site: SiteOut


# Market chart


class BarOut(Out):
    date: date
    open: float
    high: float
    low: float
    close: float
    volume: int


class CompanyOut(Out):
    market: MarketFilter
    symbol: str = Field(description="EXCHANGE:TICKER, the key for /market/bars.")
    name: str
    exchange: str = Field(description="The plain label to show, for example BSE or Nasdaq.")
    kind: BarKind = Field(description="sample: an invented company. real: a listed one.")


class CompanyList(Out):
    items: list[CompanyOut]


class MarketBars(Out):
    market: MarketFilter
    symbol: str
    currency: Currency
    kind: BarKind = Field(
        description="Decided per market. sample: invented prices of an invented company, "
        "label them as such."
    )
    source: str | None = Field(description="Where the bars came from. Null when bars is empty.")
    provider_name: str | None = Field(
        description="The licence holder, in real mode only, shown in the caption."
    )
    attribution: str | None = Field(
        description="The credit line of the bars served, shown exactly as written. "
        "Null for sample prices and when bars is empty."
    )
    adjustment: Adjustment | None = Field(
        description="splits: adjusted for splits and bonus issues, not dividends. raw: as "
        "traded. Null when bars is empty."
    )
    last_date: date | None = Field(description="The date of the last bar. Null when bars is empty.")
    bars: list[BarOut] = Field(
        description="Daily, oldest first, none newer than today minus 35 days in the market's "
        "time zone."
    )


# Courses and questions


class CourseSummary(Out):
    slug: str
    title: str
    summary: str
    market: Market
    level: Level
    delivery: Delivery
    duration_weeks: int
    lesson_count: int
    total_minutes: int
    format: str
    prerequisites: str
    price_amount: int = Field(description="Whole units of the currency.")
    price_currency: str


class CourseList(Out):
    items: list[CourseSummary]


class LessonOut(Out):
    slug: str
    title: str
    summary: str
    kind: Literal["video", "exercise", "reading", "live"]
    duration_minutes: int
    note: str | None


class ModuleOut(Out):
    slug: str
    week_number: int
    title: str
    summary: str
    lessons: list[LessonOut]


class FaqOut(Out):
    slug: str
    question: str
    answer: str


class FaqList(Out):
    items: list[FaqOut]


class CourseDetail(CourseSummary):
    description: str
    who_for: list[str]
    who_not_for: list[str]
    outcomes: list[str]
    format_details: list[str]
    modules: list[ModuleOut]
    faqs: list[FaqOut]


# Enquiries


def trim(value: Any) -> Any:
    return value.strip() if isinstance(value, str) else value


def blank_to_none(value: Any) -> Any:
    return trim(value) or None if isinstance(value, str) else value


def tidy_phone(value: Any) -> Any:
    if not isinstance(value, str):
        return value
    return value.replace(" ", "").replace("-", "") or None


# PostgreSQL text cannot hold a NUL character.
NO_NUL = r"^[^\x00]*$"
Optional_ = BeforeValidator(blank_to_none)


class EnquiryIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Annotated[
        str,
        BeforeValidator(trim),
        Field(min_length=2, max_length=100, pattern=r"^[^\x00-\x1f\x7f]*$"),
    ]
    email: Annotated[EmailStr, BeforeValidator(trim), Field(max_length=254)]
    phone: Annotated[
        Annotated[str, Field(pattern=r"^\+?[0-9]{7,15}$")] | None, BeforeValidator(tidy_phone)
    ] = Field(default=None, description="Spaces and hyphens are removed.")
    course_slug: Annotated[
        Annotated[str, Field(max_length=200, pattern=NO_NUL)] | None, Optional_
    ] = None
    message: Annotated[Annotated[str, Field(max_length=2000, pattern=NO_NUL)] | None, Optional_] = (
        None
    )
    consent: Literal[True]
    website: str | None = Field(default=None, description="Honeypot. Leave empty.")

    @model_validator(mode="wrap")
    @classmethod
    def honeypot_first(cls, data: Any, handler: ModelWrapValidatorHandler[Self]) -> Self:
        """A filled honeypot skips validation, so a bot learns nothing from errors."""
        if isinstance(data, dict) and data.get("website"):
            caught: Any = cls.model_construct
            return cast(Self, caught(website="filled"))
        return handler(data)


class EnquiryReceived(BaseModel):
    status: Literal["received"]


# Errors and health


class FieldError(BaseModel):
    field: str
    message: str


class ErrorDetail(BaseModel):
    code: Literal["not_found", "validation_error", "rate_limited", "internal_error"]
    message: str
    fields: list[FieldError] = Field(description="Empty unless the code is validation_error.")


class ErrorResponse(BaseModel):
    error: ErrorDetail


class HealthOk(BaseModel):
    status: Literal["ok"]


class HealthUnavailable(BaseModel):
    status: Literal["unavailable"]
