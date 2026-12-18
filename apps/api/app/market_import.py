"""Loads daily prices into market_bars for our own market chart.

Each place prices come from is a source adapter: an object with a name and an
async bars() method for one company. The CSV adapter is here; the provider adapters
(Twelve Data, Massive) are in app/market_fetch.py. Every adapter's bars go through
load(), which holds the rules, so the command line, the admin upload and the fetch
all check the same things.

Run, inside the api container or in apps/api:
    uv run python -m app.market_import csv --market india --symbol BSE:RELIANCE \\
        --source "BSE bhavcopy" prices.csv

The CSV has the header date,open,high,low,close,volume and one trading day per line,
with dates as YYYY-MM-DD. Loading a day again replaces that day's prices.

--adjustment says whether the prices are adjusted for splits and bonus issues
(splits, the default) or as traded (raw). A symbol keeps one mode and one source: to change
either, add --replace, which deletes its bars before loading the file.

Bars are stored as real prices; the seed alone stores sample ones. The company must
be in the admin's company list. Weekend and future dates stop the import.
Moves of more than 40 % from one close to the next, and prices with more decimals
than the currency uses, are printed as warnings: check those days against the
company's corporate actions. So are days
newer than the 35-day limit: they are stored, and show once they are old enough.
"""

import argparse
import asyncio
import csv
import logging
from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Protocol

from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.config import get_settings
from app.db import make_engine
from app.models import BAR_MARKETS, MarketBar, MarketCompany
from app.services import MARKET_ZONES, latest_bar_date

logger = logging.getLogger("edufex")

ADJUSTMENT_CHOICES = {
    "splits": "Adjusted for splits and bonus issues (not dividends)",
    "raw": "As traded, not adjusted",
}
ADJUSTMENTS = tuple(ADJUSTMENT_CHOICES)
MAX_MOVE = Decimal("0.40")
DECIMALS = {"india": 2, "us": 4}
CSV_HEADER = ["date", "open", "high", "low", "close", "volume"]
MAX_CSV_BYTES = 20 * 1024 * 1024


SWITCH = 'To switch, upload again with "Replace this company\'s real prices" ticked.'


class LoadError(ValueError):
    """A file or value that cannot be loaded. The message says where."""


class StoredConflict(LoadError):
    """The file is fine, but differs from what is stored: the fix is Replace, not the file."""


@dataclass(frozen=True)
class Bar:
    date: date
    open: Decimal
    high: Decimal
    low: Decimal
    close: Decimal
    volume: int


class Source(Protocol):
    """One place prices come from."""

    name: str

    async def bars(self, company: MarketCompany) -> Iterable[Bar]: ...


def day_text(day: date) -> str:
    """31 Jan 2025"""
    return f"{day.day} {day:%b %Y}"


def check_bar(bar: Bar, where: str) -> Bar:
    if bar.low <= 0 or bar.volume < 0:
        raise LoadError(f"{where}: prices must be above 0 and volume not below 0")
    if bar.low > min(bar.open, bar.close) or bar.high < max(bar.open, bar.close):
        raise LoadError(f"{where}: high and low must contain open and close")
    return bar


def parse_csv(text: str, name: str) -> list[Bar]:
    """Bars from the text of a CSV file. name is used in messages."""
    rows = list(csv.reader(text.splitlines()))
    if not rows or [cell.strip().lower() for cell in rows[0]] != CSV_HEADER:
        raise LoadError(f"{name}: the first line must be {','.join(CSV_HEADER)}")
    bars: dict[date, Bar] = {}
    for number, row in enumerate(rows[1:], start=2):
        if not any(cell.strip() for cell in row):
            continue
        where = f"{name} line {number}"
        if len(row) != len(CSV_HEADER):
            raise LoadError(
                f"{where}: needs 6 values, separated by commas: "
                "date, open, high, low, close, volume"
            )
        try:
            day = date.fromisoformat(row[0].strip())
        except ValueError:
            raise LoadError(f"{where}, date: write it as YYYY-MM-DD") from None
        prices = []
        for column, cell in zip(CSV_HEADER[1:5], row[1:5], strict=True):
            try:
                price = Decimal(cell.strip())
            except InvalidOperation:
                price = Decimal("NaN")
            if not price.is_finite():
                raise LoadError(f"{where}, {column}: {cell.strip()!r} is not a number")
            prices.append(price)
        open_, high, low, close = prices
        try:
            volume = int(row[5].strip())
        except ValueError:
            raise LoadError(f"{where}, volume: must be a whole number") from None
        if day in bars:
            raise LoadError(f"{where}: {day_text(day)} appears twice")
        bars[day] = check_bar(Bar(day, open_, high, low, close, volume), where)
    return sorted(bars.values(), key=lambda bar: bar.date)


def decode_csv(content: bytes, name: str) -> str:
    if len(content) > MAX_CSV_BYTES:
        raise LoadError(f"{name}: larger than 20 MB")
    try:
        return content.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise LoadError(
            f'{name}: this is not a CSV file. In Excel, choose Save As, then "CSV UTF-8"'
        ) from None


class CsvSource:
    """A file someone prepared by hand: date,open,high,low,close,volume."""

    def __init__(self, path: Path, name: str) -> None:
        self.path = path
        self.name = name

    async def bars(self, company: MarketCompany) -> list[Bar]:
        if self.path.stat().st_size > MAX_CSV_BYTES:
            raise LoadError(f"{self.path.name}: larger than 20 MB")
        return parse_csv(decode_csv(self.path.read_bytes(), self.path.name), self.path.name)


def check_series(market: str, bars: Sequence[Bar], now: datetime | None = None) -> list[str]:
    """Stops at dates that cannot be trading days. Returns warnings for a person to check."""
    today = (now or datetime.now(UTC)).astimezone(MARKET_ZONES[market]).date()
    warnings = []
    previous: Bar | None = None
    for bar in sorted(bars, key=lambda item: item.date):
        if bar.date.weekday() >= 5:
            raise LoadError(
                f"{day_text(bar.date)} is a {bar.date:%A}. "
                "Exchanges are closed then, so remove that line"
            )
        if bar.date > today:
            raise LoadError(f"{day_text(bar.date)} is in the future. Remove that line")
        prices = (bar.open, bar.high, bar.low, bar.close)
        places = max(-int(price.normalize().as_tuple().exponent) for price in prices)
        if places > DECIMALS[market]:
            warnings.append(
                f"{day_text(bar.date)}: a price has {places} decimals; usual is {DECIMALS[market]}."
            )
        if previous is not None and abs(bar.close / previous.close - 1) > MAX_MOVE:
            warnings.append(
                f"{day_text(bar.date)}: the close moved from {previous.close} to {bar.close} "
                "since the day before; check for a split or bonus issue."
            )
        previous = bar
    until = latest_bar_date(market, now or datetime.now(UTC))
    recent = [bar for bar in bars if bar.date > until]
    if recent:
        warnings.append(
            f"{len(recent)} days are after {day_text(until)}, newer than the 35-day limit. "
            "They are stored and show on the site once they are old enough."
        )
    return warnings


async def find_company(session: AsyncSession, market: str, symbol: str) -> MarketCompany:
    if market not in BAR_MARKETS:
        raise LoadError(f"Unknown market {market!r}: use india or us")
    company = await session.scalar(
        select(MarketCompany).where(MarketCompany.market == market, MarketCompany.symbol == symbol)
    )
    if company is None:
        raise LoadError(
            f"{symbol!r} is not in the {market} company list. Add it in the admin first"
        )
    if company.is_sample:
        raise LoadError(f"{company.name} is an invented company; it keeps its sample prices")
    return company


async def save_bars(
    session: AsyncSession,
    market: str,
    symbol: str,
    source: str,
    bars: Sequence[Bar],
    adjustment: str = "splits",
    *,
    replace: bool = False,
    kind: str = "real",
    attribution: str | None = None,
) -> int:
    """Adds the days that are new and replaces the ones already stored. Returns the count.

    Refuses bars whose adjustment differs from the bars already stored for the symbol,
    because mixing raw and adjusted prices draws a false jump where they meet.
    """
    if adjustment not in ADJUSTMENTS:
        raise LoadError("Choose how the prices are adjusted")
    if not bars:
        return 0
    this_symbol = (
        MarketBar.market == market,
        MarketBar.symbol == symbol,
        MarketBar.kind == kind,
    )
    if replace:
        await session.execute(delete(MarketBar).where(*this_symbol))
    stored = (
        await session.execute(
            select(MarketBar.adjustment, MarketBar.source).where(*this_symbol).distinct()
        )
    ).all()
    for stored_adjustment, stored_source in stored:
        if stored_adjustment != adjustment:
            raise StoredConflict(
                "The prices already stored for this company are "
                f'"{ADJUSTMENT_CHOICES[stored_adjustment]}", and this file says '
                f'"{ADJUSTMENT_CHOICES[adjustment]}". {SWITCH}'
            )
        if stored_source != source:
            raise StoredConflict(
                f'The prices already stored for this company came from "{stored_source}", '
                f'not "{source}". One company keeps one source. {SWITCH}'
            )
    rows = [
        {
            "market": market,
            "symbol": symbol,
            "date": bar.date,
            "open": bar.open,
            "high": bar.high,
            "low": bar.low,
            "close": bar.close,
            "volume": bar.volume,
            "source": source,
            "adjustment": adjustment,
            "kind": kind,
            "attribution": attribution,
        }
        for bar in bars
    ]
    query = insert(MarketBar)
    query = query.on_conflict_do_update(
        index_elements=["market", "symbol", "kind", "date"],
        set_={
            name: query.excluded[name]
            for name in (
                "open",
                "high",
                "low",
                "close",
                "volume",
                "source",
                "adjustment",
                "attribution",
            )
        }
        | {"updated_at": func.now()},
    )
    # PostgreSQL takes up to 65,535 parameters in one statement.
    for start in range(0, len(rows), 5000):
        await session.execute(query, rows[start : start + 5000])
    await session.commit()
    return len(rows)


async def load(
    session: AsyncSession,
    market: str,
    symbol: str,
    source: str,
    bars: Sequence[Bar],
    adjustment: str = "splits",
    *,
    attribution: str,
    replace: bool = False,
    now: datetime | None = None,
) -> tuple[int, list[str]]:
    """Checks and stores real bars for one company. Returns the count and the warnings."""
    await find_company(session, market, symbol)
    if not source.strip():
        raise LoadError("Fill in where the prices came from")
    if not attribution.strip():
        raise LoadError("Fill in the credit line the licence asks for")
    warnings = check_series(market, bars, now)
    count = await save_bars(
        session,
        market,
        symbol,
        source.strip(),
        bars,
        adjustment,
        replace=replace,
        attribution=attribution.strip(),
    )
    return count, warnings


async def run(
    source: Source,
    market: str,
    symbol: str,
    attribution: str,
    adjustment: str = "splits",
    replace: bool = False,
) -> int:
    engine = make_engine(get_settings().database_url.get_secret_value())
    try:
        async with async_sessionmaker(engine)() as session:
            company = await find_company(session, market, symbol)
            bars = list(await source.bars(company))
            count, warnings = await load(
                session,
                market,
                symbol,
                source.name,
                bars,
                adjustment,
                attribution=attribution,
                replace=replace,
            )
    finally:
        await engine.dispose()
    for warning in warnings:
        print(f"Warning: {warning}")
    return count


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m app.market_import", description=__doc__)
    adapters = parser.add_subparsers(dest="adapter", required=True)
    from_csv = adapters.add_parser("csv", help="Load one company from a CSV file")
    from_csv.add_argument("file", type=Path)
    from_csv.add_argument("--market", required=True, choices=BAR_MARKETS)
    from_csv.add_argument("--symbol", required=True, help="As in the company list, BSE:RELIANCE")
    from_csv.add_argument("--source", required=True, help="Where the file came from, shown")
    from_csv.add_argument(
        "--attribution", required=True, help="The credit line the licence asks for, shown"
    )
    from_csv.add_argument(
        "--adjustment",
        choices=ADJUSTMENTS,
        default="splits",
        help="splits (default): adjusted for splits and bonus issues. raw: as traded",
    )
    from_csv.add_argument(
        "--replace",
        action="store_true",
        help="Delete the company's stored real bars first, to change its source or adjustment",
    )
    args = parser.parse_args(argv)

    if not args.source.strip():
        parser.error("--source must name where the file came from")
    source = CsvSource(args.file, args.source.strip())
    try:
        count = asyncio.run(
            run(source, args.market, args.symbol, args.attribution, args.adjustment, args.replace)
        )
    except (LoadError, OSError) as error:
        print(f"Not loaded: {error}")
        return 1
    print(f"Loaded {count} days for {args.symbol}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
