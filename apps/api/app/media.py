import io
import re
import secrets
import warnings
from pathlib import Path

from PIL import Image, ImageOps

MAX_UPLOAD = 5 * 1024 * 1024
MAX_PIXELS = 40_000_000
MAX_SIDE = 2000
IMAGE_TYPES = {"JPEG": "jpg", "PNG": "png", "WEBP": "webp"}


# The bundled portrait. It is not the teacher, so it always needs its mark.
STAND_IN = "/media/stand-in-teacher.jpg"

# Only names made by save_media, so never the bundled photo or an outside address.
UPLOADED = re.compile(r"/media/([0-9a-f]{32}\.(?:jpg|png|webp|pdf))")


class UploadError(ValueError):
    """The message is shown to the teacher."""


def clean_upload(content: bytes, *, allow_pdf: bool) -> tuple[bytes, str]:
    """Check a file by its content and return safe bytes with an extension."""
    if len(content) > MAX_UPLOAD:
        raise UploadError("This file is larger than 5 MB. Choose a smaller one.")
    if content.startswith(b"%PDF-"):
        if not allow_pdf:
            raise UploadError("Choose a photo: JPEG, PNG or WebP.")
        if b"%%EOF" not in content[-1024:]:
            raise UploadError("This PDF is damaged. Export it again and retry.")
        return content, "pdf"
    return _clean_image(content, allow_pdf)


def _clean_image(content: bytes, allow_pdf: bool) -> tuple[bytes, str]:
    allowed = "JPEG, PNG, WebP or PDF" if allow_pdf else "JPEG, PNG or WebP"
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", Image.DecompressionBombWarning)
            original = Image.open(io.BytesIO(content), formats=list(IMAGE_TYPES))
            kind = original.format or ""
            if original.width * original.height > MAX_PIXELS:
                raise UploadError("This picture has too many pixels. Make it smaller.")
            # Saving a fresh copy drops hidden data, such as where a photo was taken.
            image = ImageOps.exif_transpose(original)
            image.thumbnail((MAX_SIDE, MAX_SIDE))
            if kind == "JPEG":
                image = image.convert("RGB")
            output = io.BytesIO()
            image.save(output, kind, exif=b"", quality=88)
    except UploadError:
        raise
    except Exception as error:  # Pillow raises many types on a broken file
        raise UploadError(f"This file cannot be used. Choose a {allowed} file.") from error
    return output.getvalue(), IMAGE_TYPES[kind]


def save_media(directory: Path, content: bytes, extension: str) -> str:
    """Store under a random name and return its /media/ path."""
    directory.mkdir(parents=True, exist_ok=True)
    name = f"{secrets.token_hex(16)}.{extension}"
    (directory / name).write_bytes(content)
    return f"/media/{name}"


def delete_media(directory: Path, path: str) -> None:
    """Delete an uploaded file. Any other path is left alone."""
    if match := UPLOADED.fullmatch(path):
        (directory / match[1]).unlink(missing_ok=True)
