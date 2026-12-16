"""Writes openapi.json, from which the web app generates its types.

Run: uv run python -m app.openapi
"""

import json
from pathlib import Path

from app.main import make_api

PATH = Path(__file__).parent.parent / "openapi.json"


def schema_text() -> str:
    return json.dumps(make_api().openapi(), indent=2, ensure_ascii=False) + "\n"


if __name__ == "__main__":
    PATH.write_text(schema_text(), encoding="utf-8")
    print(f"Wrote {PATH}")
