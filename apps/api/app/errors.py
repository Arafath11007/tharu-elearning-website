from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from app.schemas import ErrorDetail, ErrorResponse, FieldError

# Fixed wording only. Pydantic's own messages can quote what the visitor typed.
FIELD_MESSAGES = {
    "name": "Enter your name, 2 to 100 characters.",
    "email": "Enter an email address like name@example.com.",
    "phone": "Enter 7 to 15 digits.",
    "course_slug": "Choose a course from the list.",
    "message": "Shorten this to 2,000 characters.",
    "consent": "Tick the box so EduFex can keep your details and reply.",
    "website": "Leave this field empty.",
    "market": "Choose india or us.",
    "level": "Choose beginner or intermediate.",
    "symbol": "Choose a company from the list.",
    "kind": "Choose sample or real.",
}


class NotFoundError(Exception):
    pass


class InvalidFieldError(Exception):
    def __init__(self, field: str) -> None:
        self.field = field


class RateLimitedError(Exception):
    def __init__(self, retry_after: int) -> None:
        self.retry_after = retry_after


def envelope(status: int, code: Any, message: str, fields: list[FieldError]) -> JSONResponse:
    body = ErrorResponse(error=ErrorDetail(code=code, message=message, fields=fields))
    return JSONResponse(body.model_dump(), status)


def not_found() -> JSONResponse:
    return envelope(404, "not_found", "We could not find that.", [])


def validation_error(fields: list[str]) -> JSONResponse:
    errors = [
        FieldError(field=name, message=FIELD_MESSAGES.get(name, "Check the details sent."))
        for name in dict.fromkeys(fields)
    ]
    return envelope(422, "validation_error", "Some fields need attention.", errors)


def internal_error() -> JSONResponse:
    return envelope(500, "internal_error", "Something went wrong. Try again later.", [])


def field_of(error: dict[str, Any]) -> str:
    """The field's name if it is one of ours, else "body": an unknown key is visitor input."""
    location = error["loc"]
    name = location[1] if len(location) > 1 else None
    return name if name in FIELD_MESSAGES else "body"


def add_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(NotFoundError)
    async def handle_not_found(request: Request, exc: NotFoundError) -> JSONResponse:
        return not_found()

    @app.exception_handler(InvalidFieldError)
    async def handle_invalid_field(request: Request, exc: InvalidFieldError) -> JSONResponse:
        return validation_error([exc.field])

    @app.exception_handler(RequestValidationError)
    async def handle_validation(request: Request, exc: RequestValidationError) -> JSONResponse:
        return validation_error([field_of(error) for error in exc.errors()])

    @app.exception_handler(RateLimitedError)
    async def handle_rate_limit(request: Request, exc: RateLimitedError) -> JSONResponse:
        response = envelope(429, "rate_limited", "Too many enquiries. Wait, then try again.", [])
        response.headers["Retry-After"] = str(exc.retry_after)
        return response

    @app.exception_handler(HTTPException)
    async def handle_http(request: Request, exc: HTTPException) -> JSONResponse:
        # The contract has four codes, so an unknown path or method is "not found"
        # and an unreadable body is a validation error.
        if exc.status_code in (404, 405):
            return not_found()
        if exc.status_code < 500:
            return validation_error(["body"])
        return internal_error()
