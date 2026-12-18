"""Fetches daily prices from the provider chosen in the admin, under "Market data".

Runs only when the data mode is real, the licence is confirmed, the provider is
Twelve Data or Massive, and an API key is saved. The result is saved on the
settings, where the admin shows it.

Run, inside the api container (monthly from cron is enough, see the module README):
    python -m app.market_fetch                       # every active company
    python -m app.market_fetch --market us --symbol NASDAQ:AAPL

Provider documentation, checked 18 December 2026:
- Twelve Data: GET https://api.twelvedata.com/time_series, interval=1day, adjust=splits,
  key in the header "Authorization: apikey <key>". Errors are {"code", "message",
  "status": "error"}, sometimes inside an HTTP 200.
- Massive (formerly Polygon): GET https://api.massive.com/v2/aggs/ticker/{ticker}/range/1/
  day/{from}/{to}, adjusted=true (splits), sort=asc, limit up to 50000, next_url for
  more pages, key in the header "Authorization: Bearer <key>". US stocks only.
"""

import argparse
import asyncio
import logging
from collections.abc import Awaitable, Callable, Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal, InvalidOperation
from typing import Any
from zoneinfo import ZoneInfo

import httpx
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app import key_box
from app.config import get_settings
from app.db import make_engine
from app.market_import import Bar, LoadError, check_bar, load
from app.models import MarketBar, MarketCompany, MarketDataSettings

logger = logging.getLogger("edufex")

TIMEOUT = httpx.Timeout(20.0)
FIRST_FETCH = timedelta(days=3 * 366)  # history the first time a company is fetched
NEW_YORK = ZoneInfo("America/New_York")
MIC_CODES = {"BSE": "XBOM", "NSE": "XNSE", "NASDAQ": "XNAS", "NYSE": "XNYS"}

UNREADABLE_KEY = "The saved API key can't be read; enter it again."
REFUSED = "The provider refused the API key, or the plan does not include this"

Sleep = Callable[[float], Awaitable[None]]


@dataclass(frozen=True)
class Company:
    """What an adapter needs, copied so a rollback cannot expire it."""

    market: str
    symbol: str
    name: str
    isin: str | None


class FetchError(Exception):
    """A problem worth showing in the admin. Never contains the API key."""


class RateLimited(FetchError):
    pass


def ticker(company: Company) -> tuple[str, str]:
    """("BSE", "M&M") from "BSE:M_M"."""
    exchange, _, code = company.symbol.partition(":")
    return exchange, code.replace("_", "&")


def number(value: Any, where: str) -> Decimal:
    try:
        result = Decimal(str(value))
    except InvalidOperation:
        raise FetchError(f"{where}: the provider sent {value!r} as a price") from None
    if not result.is_finite():
        raise FetchError(f"{where}: the provider sent {value!r} as a price")
    return result


def make_bar(day: date, o: Any, h: Any, low: Any, c: Any, v: Any, where: str) -> Bar:
    try:
        volume = round(float(v or 0))
    except (TypeError, ValueError):
        raise FetchError(f"{where}: the provider sent {v!r} as volume") from None
    bar = Bar(day, number(o, where), number(h, where), number(low, where), number(c, where), volume)
    try:
        return check_bar(bar, where)
    except LoadError as error:
        raise FetchError(str(error)) from None


async def get_json(client: httpx.AsyncClient, url: str, **options: Any) -> Any:
    try:
        response = await client.get(url, timeout=TIMEOUT, **options)
    except httpx.TimeoutException:
        raise FetchError("The provider did not answer within 20 seconds") from None
    except httpx.HTTPError as error:
        raise FetchError(f"Could not reach the provider ({type(error).__name__})") from None
    if response.status_code == 429:
        raise RateLimited("The provider's request limit was reached. Try again later")
    if response.status_code in (401, 403):
        raise FetchError(REFUSED)
    if response.status_code >= 400:
        raise FetchError(f"The provider answered with error {response.status_code}")
    try:
        return response.json()
    except ValueError:
        raise FetchError("The provider's answer was not readable") from None


class TwelveData:
    name = "Twelve Data"
    url = "https://api.twelvedata.com/time_series"
    pause = 8.0  # the free plan allows 8 requests a minute

    def __init__(self, client: httpx.AsyncClient, key: str) -> None:
        self.client = client
        self.headers = {"Authorization": f"apikey {key}"}

    def params(self, company: Company) -> dict[str, str]:
        exchange, code = ticker(company)
        # Indian tickers differ between data vendors; the ISIN does not.
        if company.market == "india" and company.isin:
            return {"isin": company.isin, "mic_code": MIC_CODES.get(exchange, "XBOM")}
        return {"symbol": code, "mic_code": MIC_CODES.get(exchange, "")}

    async def bars(self, company: Company, start: date, end: date) -> list[Bar]:
        params = self.params(company) | {
            "interval": "1day",
            "start_date": start.isoformat(),
            "end_date": end.isoformat(),
            "order": "asc",
            "adjust": "splits",
            "outputsize": "5000",
        }
        body = await get_json(self.client, self.url, params=params, headers=self.headers)
        if not isinstance(body, dict):
            raise FetchError("The provider's answer was not readable")
        if body.get("status") == "error":
            code = body.get("code")
            if code == 429:
                raise RateLimited("The provider's request limit was reached. Try again later")
            if code in (401, 403):
                raise FetchError(
                    "The provider refused the API key, or the plan does not include this"
                )
            if code == 400 and "data" in str(body.get("message", "")).lower():
                return []  # no data in that range
            raise FetchError(f"The provider answered with error {code}")
        bars = []
        for item in body.get("values") or []:
            day = date.fromisoformat(str(item["datetime"])[:10])
            bars.append(
                make_bar(
                    day, item["open"], item["high"], item["low"], item["close"],
                    item.get("volume"), f"{company.symbol} {day}",
                )
            )  # fmt: skip
        return bars


class Massive:
    name = "Massive"
    url = "https://api.massive.com/v2/aggs/ticker/{ticker}/range/1/day/{start}/{end}"
    pause = 12.0  # the free plan allows 5 requests a minute

    def __init__(self, client: httpx.AsyncClient, key: str) -> None:
        self.client = client
        self.headers = {"Authorization": f"Bearer {key}"}

    async def bars(self, company: Company, start: date, end: date) -> list[Bar]:
        if company.market != "us":
            raise FetchError("Massive has US prices only")
        _, code = ticker(company)
        url: str | None = self.url.format(ticker=code, start=start, end=end)
        params: dict[str, str] | None = {"adjusted": "true", "sort": "asc", "limit": "50000"}
        bars = []
        pages = 0
        while url and pages < 20:
            body = await get_json(self.client, url, params=params, headers=self.headers)
            if not isinstance(body, dict) or body.get("status") not in ("OK", "DELAYED"):
                raise FetchError("The provider's answer was not readable")
            for item in body.get("results") or []:
                day = datetime.fromtimestamp(item["t"] / 1000, UTC).astimezone(NEW_YORK).date()
                bars.append(
                    make_bar(
                        day, item["o"], item["h"], item["l"], item["c"], item.get("v"),
                        f"{company.symbol} {day}",
                    )
                )  # fmt: skip
            url, params, pages = body.get("next_url"), None, pages + 1
        return bars


PROVIDERS: dict[str, type[TwelveData] | type[Massive]] = {
    "twelve_data": TwelveData,
    "massive": Massive,
}


def make_client() -> httpx.AsyncClient:
    """Tests replace this with a client whose transport is mocked."""
    return httpx.AsyncClient(follow_redirects=False)


def refusal(settings: MarketDataSettings | None) -> str | None:
    """Why a fetch may not run now, in plain words. None when it may."""
    if settings is None or settings.data_mode != "real":
        return "Fetching runs only in real data mode."
    if not settings.licence_confirmed:
        return "Fetching runs only once the licence is confirmed."
    if settings.provider_kind not in PROVIDERS:
        return "Choose Twelve Data or Massive as the provider to fetch prices."
    if not settings.api_key:
        return "Save the provider's API key first."
    return None


async def fetch(
    session: AsyncSession,
    *,
    secret: str,
    market: str | None = None,
    symbol: str | None = None,
    now: datetime | None = None,
    sleep: Sleep = asyncio.sleep,
) -> str:
    """Fetches and stores new days. Returns the result, which is also saved on the settings."""
    now = now or datetime.now(UTC)
    settings = await session.scalar(select(MarketDataSettings).order_by(MarketDataSettings.id))
    problem = refusal(settings)
    if problem or settings is None:
        return problem or ""
    query = select(MarketCompany).where(MarketCompany.active).order_by(MarketCompany.id)
    if market:
        query = query.where(MarketCompany.market == market)
    if symbol:
        query = query.where(MarketCompany.symbol == symbol)
    targets = [
        Company(row.market, row.symbol, row.name, row.isin) for row in await session.scalars(query)
    ]
    provider_name = settings.provider_name or ""
    key = key_box.decrypt(settings.api_key or "", secret)
    if key is None:
        return await save_result(session, now, UNREADABLE_KEY)
    kind = settings.provider_kind

    loaded, problems, warnings = 0, [], 0
    async with make_client() as client:
        provider = PROVIDERS[kind](client, key)
        for position, company in enumerate(targets):
            if position:
                await sleep(provider.pause)
            latest = await session.scalar(
                select(func.max(MarketBar.date)).where(
                    MarketBar.market == company.market,
                    MarketBar.symbol == company.symbol,
                    MarketBar.kind == "real",
                )
            )
            end = now.date() - timedelta(days=1)
            start = latest + timedelta(days=1) if latest else end - FIRST_FETCH
            if start > end:
                continue
            try:
                bars = await provider.bars(company, start, end)
                bars = [bar for bar in bars if start <= bar.date <= end and bar.date.weekday() < 5]
                count, found = await load(
                    session, company.market, company.symbol, provider_name, bars, now=now
                )
            except RateLimited as error:
                await session.rollback()
                problems.append(f"{company.name}: {error}")
                break
            except (FetchError, LoadError) as error:
                await session.rollback()
                problems.append(f"{company.name}: {error}")
                continue
            loaded += count
            warnings += len(found)

    result = f"{provider.name}: {loaded} days for {len(targets)} companies."
    if warnings:
        result += f" {warnings} warnings to check (large moves or extra decimals)."
    if problems:
        result += " Problems: " + " ".join(problems[:10])
        if len(problems) > 10:
            result += f" And {len(problems) - 10} more."
    if not targets:
        result = "No active company matched, so nothing was fetched."
    logger.info("Market fetch finished: %d days, %d problems", loaded, len(problems))
    return await save_result(session, now, result)


async def save_result(session: AsyncSession, now: datetime, result: str) -> str:
    settings = await session.scalar(select(MarketDataSettings).order_by(MarketDataSettings.id))
    assert settings is not None
    settings.last_fetch_at = now
    settings.last_fetch_result = result
    await session.commit()
    return result


async def run(market: str | None, symbol: str | None) -> str:
    engine = make_engine(get_settings().database_url.get_secret_value())
    try:
        async with async_sessionmaker(engine, expire_on_commit=False)() as session:
            secret = get_settings().secret_key.get_secret_value()
            return await fetch(session, market=market, symbol=symbol, secret=secret)
    finally:
        await engine.dispose()


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m app.market_fetch", description=__doc__)
    parser.add_argument("--market", choices=("india", "us"))
    parser.add_argument("--symbol", help="One company, as in the admin, for example NASDAQ:AAPL")
    args = parser.parse_args(argv)
    result = asyncio.run(run(args.market, args.symbol))
    print(result)
    return 0 if "days for" in result and "Problems:" not in result else 1


if __name__ == "__main__":
    raise SystemExit(main())
