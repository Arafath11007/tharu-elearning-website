import asyncio
import logging

import httpx

from app.config import Settings

logger = logging.getLogger("edufex")


class Revalidator:
    """Asks the web app to refresh its pages, without making the admin wait."""

    def __init__(self, settings: Settings) -> None:
        self._url = f"{settings.web_url.rstrip('/')}/api/revalidate" if settings.web_url else None
        self._secret = settings.revalidate_secret.get_secret_value()
        self._tasks: set[asyncio.Task[None]] = set()

    def trigger(self) -> None:
        if not self._url:
            return
        task = asyncio.create_task(self._call(self._url))
        self._tasks.add(task)
        task.add_done_callback(self._tasks.discard)

    async def drain(self) -> None:
        await asyncio.gather(*self._tasks)

    async def _call(self, url: str) -> None:
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.post(url, headers={"x-revalidate-secret": self._secret})
            if response.status_code != 200:
                logger.warning("Web refresh answered %s", response.status_code)
        except httpx.HTTPError as error:
            logger.warning("Web refresh failed: %s", type(error).__name__)
