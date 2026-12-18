import logging
from typing import Annotated, Any

from fastapi import APIRouter, BackgroundTasks, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app import repositories, services
from app.db import get_session
from app.errors import RateLimitedError
from app.rate_limit import client_key
from app.schemas import (
    BarKind,
    CompanyList,
    CourseDetail,
    CourseList,
    EnquiryIn,
    EnquiryReceived,
    ErrorResponse,
    FaqList,
    HealthOk,
    HealthUnavailable,
    LevelFilter,
    MarketBars,
    MarketFilter,
    ProfileOut,
)

logger = logging.getLogger("edufex")

Session = Annotated[AsyncSession, Depends(get_session)]
Responses = dict[int | str, dict[str, Any]]

NOT_FOUND: Responses = {404: {"model": ErrorResponse, "description": "Not found"}}
INVALID: Responses = {422: {"model": ErrorResponse, "description": "Invalid body or query value"}}
RATE_LIMITED: Responses = {
    429: {
        "model": ErrorResponse,
        "description": "Too many enquiries",
        "headers": {
            "Retry-After": {"description": "Seconds to wait.", "schema": {"type": "integer"}}
        },
    }
}
INTERNAL: Responses = {500: {"model": ErrorResponse, "description": "Unexpected error"}}

router = APIRouter(prefix="/api/v1", responses=INTERNAL)
health_router = APIRouter()


def limit_enquiries(request: Request) -> None:
    key = client_key(request.client.host if request.client else None)
    wait = request.app.state.enquiry_limiter.hit(key)
    if wait is not None:
        raise RateLimitedError(wait)


@router.get("/profile", responses=NOT_FOUND, tags=["content"])
async def get_profile(session: Session) -> ProfileOut:
    return await services.get_profile(session)


@router.get("/courses", responses=INVALID, tags=["content"])
async def list_courses(
    session: Session, market: MarketFilter | None = None, level: LevelFilter | None = None
) -> CourseList:
    return await services.list_courses(session, market, level)


@router.get("/courses/{slug}", responses=NOT_FOUND | INVALID, tags=["content"])
async def get_course(session: Session, slug: str) -> CourseDetail:
    return await services.get_course(session, slug)


@router.get("/faqs", tags=["content"])
async def list_faqs(session: Session) -> FaqList:
    return await services.list_general_faqs(session)


@router.get("/market/bars", responses=NOT_FOUND | INVALID, tags=["market"])
async def get_market_bars(session: Session, market: MarketFilter, symbol: str) -> MarketBars:
    return await services.get_market_bars(session, market, symbol)


@router.get("/market/companies", responses=INVALID, tags=["market"])
async def list_market_companies(
    session: Session, market: MarketFilter | None = None, kind: BarKind | None = None
) -> CompanyList:
    return await services.list_market_companies(session, market, kind)


@router.post(
    "/enquiries",
    status_code=201,
    dependencies=[Depends(limit_enquiries)],
    responses=INVALID | RATE_LIMITED,
    tags=["enquiries"],
)
async def create_enquiry(
    session: Session, enquiry: EnquiryIn, request: Request, after_answer: BackgroundTasks
) -> EnquiryReceived:
    alerts = request.app.state.alerts
    enquiry_id = await services.receive_enquiry(session, enquiry, alerts.has_mail_server)
    if enquiry_id is not None:
        after_answer.add_task(alerts.trigger, enquiry_id)
    return EnquiryReceived(status="received")


@health_router.get(
    "/health",
    response_model=HealthOk,
    responses={503: {"model": HealthUnavailable, "description": "The database does not answer"}},
    tags=["health"],
)
async def get_health(session: Session) -> HealthOk | JSONResponse:
    try:
        await repositories.database_answers(session)
    except (SQLAlchemyError, OSError) as error:
        logger.error("Health check failed: %s", type(error).__name__)
        return JSONResponse({"status": "unavailable"}, 503)
    return HealthOk(status="ok")
