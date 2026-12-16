"""Run: uv run python -m app.seed [--if-empty]"""

import asyncio
import sys

from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.db import make_engine
from app.main import set_up_logging
from app.seed.run import seed


async def main() -> None:
    settings = get_settings()
    engine = make_engine(settings.database_url.get_secret_value())
    async with AsyncSession(engine) as session:
        await seed(session, settings.media_dir, only_if_empty="--if-empty" in sys.argv)
    await engine.dispose()


if __name__ == "__main__":
    set_up_logging()
    asyncio.run(main())
