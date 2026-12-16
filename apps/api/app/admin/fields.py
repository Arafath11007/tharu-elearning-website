"""Form fields SQLAdmin does not have: lists, repeated rows and uploads."""

from collections.abc import Mapping, Sequence
from typing import Any
from urllib.parse import urlsplit

from markupsafe import Markup
from starlette.datastructures import UploadFile
from wtforms import Field, IntegerField, SelectMultipleField, TextAreaField, ValidationError
from wtforms.utils import unset_value
from wtforms.validators import StopValidation
from wtforms.widgets import CheckboxInput, ListWidget

from app.media import MAX_UPLOAD

REMOVE = object()
"""The value of an UploadField whose file should be taken away."""


def is_web_link(value: str) -> bool:
    parts = urlsplit(value)
    return parts.scheme in ("http", "https") and bool(parts.netloc)


class PositionField(IntegerField):
    """A number that may be left blank, which then means "at the end"."""

    def process_formdata(self, valuelist: list[Any]) -> None:
        if valuelist and str(valuelist[0]).strip():
            super().process_formdata(valuelist)
        else:
            self.data: int | None = None


class LinesField(TextAreaField):
    """A list of short texts, typed one per line."""

    def _value(self) -> str:
        return "\n".join(self.data or [])

    def process_formdata(self, valuelist: list[Any]) -> None:
        lines = valuelist[0].splitlines() if valuelist else []
        self.data: Any = [line.strip() for line in lines if line.strip()]


class DayBox(CheckboxInput):
    """Without "required", which a browser would apply to every single day."""

    validation_attrs = ["disabled"]

    def __call__(self, field: Any, **kwargs: Any) -> Markup:
        # The list's own class would reach every box otherwise.
        return super().__call__(field, **kwargs | {"class": "form-check-input"})


class WeekdaysField(SelectMultipleField):
    """Tick boxes, because a multiple-choice list needs the Ctrl key."""

    widget = ListWidget(prefix_label=False)
    option_widget = DayBox()

    def __init__(self, label: str | None = None, validators: Any = None, **kwargs: Any) -> None:
        days = ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")
        kwargs["choices"] = list(enumerate(days, start=1))
        super().__init__(label, validators, coerce=int, **kwargs)

    def pre_validate(self, form: Any) -> None:
        if not self.data:
            raise StopValidation("Tick at least one day.")
        super().pre_validate(form)


class RowsWidget:
    """Rows that can be added, removed and moved. The buttons work through admin.js."""

    def __call__(self, field: "RowsField", **kwargs: Any) -> Markup:
        rows = Markup("").join(self._row(field, row) for row in field.data or [])
        return Markup(
            '<div id="{id}" data-rows>{rows}'
            '<button type="button" class="btn" data-rows-add>Add another</button>'
            "<template>{blank}</template>"
            '<p class="help" role="status" data-rows-note></p></div>'
        ).format(id=field.id, rows=rows, blank=self._row(field, {}))

    def _row(self, field: "RowsField", row: Mapping[str, str]) -> Markup:
        inputs = Markup("").join(
            self._input(f"{field.name}__{part}", label, row.get(part, ""), field.part_choices)
            for part, label in field.parts.items()
        )
        return Markup(
            '<div class="rows-item" data-rows-item>{inputs}<div class="btn-list">'
            '<button type="button" class="btn btn-sm" data-rows-up>Move up</button>'
            '<button type="button" class="btn btn-sm" data-rows-remove>Remove</button>'
            "</div></div>"
        ).format(inputs=inputs)

    def _input(
        self, name: str, label: str, value: str, choices: Mapping[str, Mapping[str, str]]
    ) -> Markup:
        part = name.rsplit("__", 1)[1]
        if part in choices:
            options = Markup("").join(
                Markup('<option value="{}"{}>{}</option>').format(
                    key, Markup(" selected") if key == value else "", text
                )
                for key, text in choices[part].items()
            )
            control = Markup('<select class="form-select" name="{}">{}</select>').format(
                name, options
            )
        elif part == "body":
            control = Markup(
                '<textarea class="form-control" rows="3" name="{}">{}</textarea>'
            ).format(name, value)
        else:
            control = Markup('<input class="form-control" name="{}" value="{}">').format(
                name, value
            )
        return Markup('<label class="form-label">{}{}</label>').format(label, control)


class RowsField(Field):
    """A list of small records, such as {"title", "body"}, stored as JSON."""

    widget = RowsWidget()

    def __init__(
        self,
        label: str | None = None,
        validators: Any = None,
        parts: Mapping[str, str] | None = None,
        part_choices: Mapping[str, Mapping[str, str]] | None = None,
        **kwargs: Any,
    ) -> None:
        self.parts = parts or {}
        self.part_choices = part_choices or {}
        super().__init__(label, validators, **kwargs)

    def process(
        self, formdata: Any, data: Any = unset_value, extra_filters: Sequence[Any] | None = None
    ) -> None:
        self.process_errors: list[str] = []
        if formdata is None:
            self.data = [] if data is unset_value else data or []
            return
        columns = [formdata.getlist(f"{self.name}__{part}") for part in self.parts]
        rows = [
            {
                part: str(value).replace("\r\n", "\n").strip()
                for part, value in zip(self.parts, row, strict=True)
            }
            for row in zip(*columns, strict=False)
        ]
        typed = [part for part in self.parts if part not in self.part_choices]
        self.data = [row for row in rows if any(row[part] for part in typed)]

    def pre_validate(self, form: Any) -> None:
        for row in self.data:
            if not all(row.values()):
                raise ValidationError("Fill in every box in each row, or remove the row.")
            for part, choices in self.part_choices.items():
                if row[part] not in choices:
                    raise ValidationError("Choose a value from the list.")


class UploadWidget:
    """The template passes the stored path as "current", also after a failed save."""

    def __call__(self, field: "UploadField", current: str | None = None, **kwargs: Any) -> Markup:
        stored = Markup("")
        if current:
            is_image = current.startswith("/media/") and not current.endswith(".pdf")
            shown = (
                Markup('<img src="{}" alt="Current file" class="upload-preview">')
                if is_image
                else Markup(
                    '<a href="{0}" target="_blank" rel="noopener">Open the current file</a>'
                )
            ).format(current)
            stored = Markup(
                '<div class="upload-current">{}<label class="form-check">'
                '<input type="checkbox" class="form-check-input" name="{}__remove" value="1"{}>'
                " Remove it</label></div>"
            ).format(shown, field.name, Markup(" checked") if field.data is REMOVE else "")
        accept = ".jpg,.jpeg,.png,.webp" + (",.pdf" if field.allow_pdf else "")
        chooser = Markup(
            '<input type="file" class="form-control" id="{}" name="{}" accept="{}" '
            'data-max-bytes="{}" data-unticks="{}">'
        ).format(field.id, field.name, accept, MAX_UPLOAD, field.unticks)
        if field.allow_link:
            chooser += Markup(
                '<label class="form-label mt-2">Or paste a web address'
                '<input type="url" class="form-control" name="{}__link" '
                'placeholder="https://" value="{}"></label>'
            ).format(field.name, field.typed_link)
        if isinstance(field.data, UploadFile) and not field.errors:
            chooser += Markup(
                '<span class="field-error">The file you chose was not kept. Choose it again.</span>'
            )
        return stored + chooser


class UploadField(Field):
    """Keeps the stored path, unless a file is chosen, a link is pasted or it is removed."""

    widget = UploadWidget()

    def __init__(
        self,
        label: str | None = None,
        validators: Any = None,
        allow_pdf: bool = False,
        allow_link: bool = False,
        unticks: str = "",
        **kwargs: Any,
    ) -> None:
        """unticks: the name of a tick box that no longer applies once a file is chosen."""
        self.allow_pdf = allow_pdf
        self.allow_link = allow_link
        self.unticks = unticks
        self.typed_link = ""
        super().__init__(label, validators, **kwargs)

    def process(
        self, formdata: Any, data: Any = unset_value, extra_filters: Sequence[Any] | None = None
    ) -> None:
        self.process_errors: list[str] = []
        if formdata is None:
            self.data = None if data is unset_value else data
            return
        files = [f for f in formdata.getlist(self.name) if isinstance(f, UploadFile) and f.filename]
        links = [link.strip() for link in formdata.getlist(f"{self.name}__link") if link.strip()]
        self.raw_data = files or links
        if files:
            self.data = files[0]
        elif links and self.allow_link:
            self.data = self.typed_link = links[0]
        elif formdata.getlist(f"{self.name}__remove"):
            self.data = REMOVE
        else:
            self.data = None

    def pre_validate(self, form: Any) -> None:
        if isinstance(self.data, str) and not is_web_link(self.data):
            raise ValidationError("Enter a full address starting with https://")
