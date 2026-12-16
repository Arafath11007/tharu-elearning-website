"""What every content page in the admin shares."""

import logging
import re
import unicodedata
from collections.abc import Mapping, Sequence
from pathlib import Path
from typing import Any, ClassVar

from markupsafe import Markup
from sqladmin import ModelView
from sqladmin.exceptions import ModelValidationError
from sqlalchemy import Integer, SmallInteger, Text, func, inspect, select
from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool
from starlette.datastructures import UploadFile
from starlette.requests import Request
from wtforms import SelectField, StringField

from app.admin.fields import REMOVE, PositionField, UploadField, is_web_link
from app.media import (
    MAX_UPLOAD,
    UPLOADED,
    UploadError,
    clean_upload,
    delete_media,
    save_media,
)
from app.models import MEDIA_COLUMNS

logger = logging.getLogger("edufex")

STATUS_CHOICES = {"draft": "Draft (hidden from the site)", "published": "Published"}
STATUS_HELP = "Drafts are kept here and never shown on the site."
ORDER_HELP = "Smaller numbers come first. Leave blank to put it at the end."
SMALLEST, LARGEST = 0, 32_000


def slugify(text: str) -> str:
    ascii_text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", ascii_text.lower()).strip("-")[:60].strip("-") or "item"


def choice_label(choices: Mapping[str, str]) -> Any:
    return lambda row, name: choices.get(getattr(row, name), getattr(row, name))


class ContentView(ModelView):
    """Describes a form with plain words; SQLAdmin's options are derived from them."""

    sections: ClassVar[Mapping[str, Sequence[str]]] = {}
    """Heading to field names, in the order shown."""
    labels: ClassVar[Mapping[str, str]] = {}
    help: ClassVar[Mapping[str, str]] = {}
    choices: ClassVar[Mapping[str, Mapping[str, str]]] = {}
    long_text: ClassVar[Mapping[str, int]] = {}
    """Field to number of rows. Other text fields get one line."""
    numbers: ClassVar[Mapping[str, tuple[int, int]]] = {}
    """Field to lowest and highest value."""
    links: ClassVar[Sequence[str]] = ()
    title_field: ClassVar[str] = "title"
    parent: ClassVar[str | None] = None
    """The relationship within which slugs are unique."""

    can_view_details = False
    can_export = False
    page_size = 50

    def __init__(self) -> None:
        cls = type(self)
        choices = {"status": STATUS_CHOICES, **self.choices}
        help_text = {"status": STATUS_HELP, "sort_order": ORDER_HELP, **self.help}
        labels: dict[Any, str] = {"status": "Status", "sort_order": "Position", **self.labels}
        fields = [name for names in self.sections.values() for name in names]
        overrides = {**self.form_overrides}
        if "sort_order" in fields:
            overrides["sort_order"] = PositionField
        arguments = {name: dict(value) for name, value in self.form_args.items()}
        widgets = {name: dict(value) for name, value in self.form_widget_args.items()}
        columns: Any = inspect(cls.model).columns

        for name in fields:
            args = arguments.setdefault(name, {})
            if name in help_text:
                args["description"] = help_text[name]
            if name in choices:
                overrides[name] = SelectField
                args["choices"] = list(choices[name].items())
                widgets[name] = {"class": "form-select"}
            elif name in self.long_text:
                widgets[name] = {"class": "form-control", "rows": self.long_text[name]}
            elif name in columns and isinstance(columns[name].type, Text):
                overrides.setdefault(name, StringField)
            if name in self.numbers:
                low, high = self.numbers[name]
                widgets[name] = {"class": "form-control", "min": low, "max": high}

        cls.form_columns = fields
        cls.form_overrides = overrides
        cls.form_args = arguments
        cls.form_widget_args = widgets
        cls.column_labels = labels
        cls.column_details_list = [self.title_field]
        cls.column_formatters = {
            **{n: choice_label(choices[n]) for n in choices if n in self.column_list},
            **self.column_formatters,
            self.title_field: self._edit_link,
        }
        if not self.column_default_sort:
            cls.column_default_sort = [("sort_order", False), ("id", False)]
        super().__init__()

    def _edit_link(self, row: Any, name: str, request: Request) -> Markup:
        url = self._build_url_for("admin:edit", request, row)
        return Markup('<a href="{}">{}</a>').format(url, getattr(row, name))

    # Saving

    async def on_model_change(
        self,
        data: dict[str, Any],
        model: Any,
        is_created: bool,
        request: Request,
        session: Session | AsyncSession | None = None,
    ) -> None:
        assert isinstance(session, AsyncSession)
        self._remember_files(model, request)
        errors = await self._store_uploads(data, request)
        columns: Any = inspect(type(self).model).columns
        for name, value in data.items():
            if isinstance(value, str):
                data[name] = value = value.replace("\r\n", "\n").replace("\x00", "").strip()
                if not value and name in columns and not columns[name].nullable:
                    errors[name] = "Fill this in."
                if value and name in self.links and not is_web_link(value):
                    errors[name] = "Enter a full address starting with https://"
            elif isinstance(value, int) and name in columns and name != "sort_order":
                low, high = self.numbers.get(name, (SMALLEST, LARGEST))
                if isinstance(columns[name].type, (Integer, SmallInteger)) and not (
                    low <= value <= high
                ):
                    errors[name] = f"Enter a number from {low} to {high}."
        errors |= self.check(data)
        if errors:
            raise ModelValidationError(**errors)

        if "sort_order" in data and data["sort_order"] is None:
            last = await session.scalar(select(func.max(type(self).model.sort_order)))  # type: ignore[attr-defined]
            data["sort_order"] = (last or 0) + 10
        if is_created:
            data["slug"] = await self._free_slug(data, session)

    def check(self, data: dict[str, Any]) -> dict[str, str]:
        """Rules of one page. Returns field names with messages."""
        return {}

    def slug_text(self, data: dict[str, Any]) -> str:
        return str(data[self.title_field])

    async def _free_slug(self, data: dict[str, Any], session: AsyncSession) -> str:
        model: Any = type(self).model
        base = slugify(self.slug_text(data))
        query = select(model.slug).where(model.slug.startswith(base, autoescape=True))
        if self.parent:
            query = query.where(getattr(model, f"{self.parent}_id") == int(data[self.parent]))
        taken = set((await session.scalars(query)).all())
        slug, number = base, 2
        while slug in taken:
            slug, number = f"{base}-{number}", number + 1
        return slug

    async def _store_uploads(self, data: dict[str, Any], request: Request) -> dict[str, str]:
        """Swap each upload for its stored path. An untouched field keeps its value."""
        errors = {}
        directory: Path = request.app.state.media_dir
        stored: list[str] = []
        request.state.stored_files = stored
        for name in self._upload_fields():
            value = data.pop(name)
            if value is REMOVE:
                data[name] = None
            elif isinstance(value, str):
                data[name] = value
            elif isinstance(value, UploadFile):
                content = await value.read(MAX_UPLOAD + 1)
                allow_pdf = bool(self.form_args[name].get("allow_pdf"))
                try:
                    clean, extension = await run_in_threadpool(
                        clean_upload, content, allow_pdf=allow_pdf
                    )
                except UploadError as error:
                    errors[name] = str(error)
                else:
                    data[name] = await run_in_threadpool(save_media, directory, clean, extension)
                    stored.append(data[name])
        return errors

    def _upload_fields(self) -> list[str]:
        return [str(name) for name, field in self.form_overrides.items() if field is UploadField]

    def _remember_files(self, model: Any, request: Request) -> None:
        paths = [getattr(model, name) for name in self._upload_fields()]
        request.state.old_files = [path for path in paths if path]

    async def _delete_unused(self, request: Request, kind: str) -> None:
        """Delete remembered files that no row uses. A failure never undoes the save."""
        try:
            for path in getattr(request.state, kind, []):
                if not UPLOADED.fullmatch(path):
                    continue
                async with self.session_maker() as session:
                    uses = [
                        await session.scalar(
                            select(func.count()).where(column.endswith(path, autoescape=True))
                        )
                        for column in MEDIA_COLUMNS
                    ]
                if not any(uses):
                    directory = request.app.state.media_dir
                    await run_in_threadpool(delete_media, directory, path)
        except Exception as error:
            logger.warning("Could not delete an unused upload: %s", type(error).__name__)

    async def insert_model(self, request: Request, data: dict[str, Any]) -> Any:
        try:
            return await super().insert_model(request, data)
        except Exception as error:
            await self._delete_unused(request, "stored_files")
            if isinstance(error, DBAPIError):
                raise self._could_not_save() from error
            raise

    async def update_model(self, request: Request, pk: str, data: dict[str, Any]) -> Any:
        try:
            row = await super().update_model(request, pk, data)
        except Exception as error:
            await self._delete_unused(request, "stored_files")
            if isinstance(error, DBAPIError):
                raise self._could_not_save() from error
            raise
        await self._delete_unused(request, "old_files")
        return row

    async def on_model_delete(
        self, model: Any, request: Request, session: Session | AsyncSession | None = None
    ) -> None:
        self._remember_files(model, request)

    async def delete_model(self, request: Request, pk: Any) -> None:
        await super().delete_model(request, pk)
        await self._delete_unused(request, "old_files")

    def _could_not_save(self) -> ModelValidationError:
        return ModelValidationError("This could not be saved. Check the values and try again.")

    # The site refreshes after every change.

    async def after_model_change(
        self,
        data: dict[str, Any],
        model: Any,
        is_created: bool,
        request: Request,
        session: Session | AsyncSession | None = None,
    ) -> None:
        request.app.state.revalidator.trigger()

    async def after_model_delete(
        self, model: Any, request: Request, session: Session | AsyncSession | None = None
    ) -> None:
        request.app.state.revalidator.trigger()
