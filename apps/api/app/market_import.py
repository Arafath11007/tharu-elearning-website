"""Loads daily prices into market_bars for our own market chart.

Each place prices come from is a source adapter: an object with a name and a
bars() method. Only the CSV adapter exists so far; the adapters for real data
sources follow once the owner has chosen from docs/modules/market-chart/data-sources.md.

Run, inside the api container or in apps/api:
    uv run python -m app.market_import csv --market india --symbol BSE:RELIANCE \\
        --source "BSE bhavcopy" prices.csv

The CSV has the header date,open,high,low,close,volume and one trading day per line,
with dates as YYYY-MM-DD. Loading a day again replaces that day's prices.

--adjustment says whether the prices are adjusted for splits and bonus issues
(splits, the default) or as traded (raw). A symbol keeps one mode and one source: to change
either, add --replace, which deletes its bars before loading the file.

Weekend and future dates stop the import. Moves of more than 40 % from one close
to the next, and prices with more decimals than the currency uses, are printed as
warnings: check those days against the company's corporate actions.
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
from app.market_symbols import SYMBOLS
from app.models import MarketBar
from app.services import MARKET_ZONES

logger = logging.getLogger("edufex")

ADJUSTMENTS = ("splits", "raw")
MAX_MOVE = Decimal("0.40")
DECIMALS = {"india": 2, "us": 4}
CSV_HEADER = ["date", "open", "high", "low", "close", "volume"]
MAX_CSV_BYTES = 20 * 1024 * 1024


class LoadError(ValueError):
    """A file or value that cannot be loaded. The message says where."""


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

    def bars(self, market: str, symbol: str) -> Iterable[Bar]: ...


def check_bar(bar: Bar, where: str) -> Bar:
    if bar.low <= 0 or bar.volume < 0:
        raise LoadError(f"{where}: prices must be above 0 and volume not below 0")
    if bar.low > min(bar.open, bar.close) or bar.high < max(bar.open, bar.close):
        raise LoadError(f"{where}: high and low must contain open and close")
    return bar


class CsvSource:
    """A file someone prepared by hand: date,open,high,low,close,volume."""

    def __init__(self, path: Path, name: str) -> None:
        self.path = path
        self.name = name

    def bars(self, market: str, symbol: str) -> list[Bar]:
        if self.path.stat().st_size > MAX_CSV_BYTES:
            raise LoadError(f"{self.path.name}: larger than 20 MB")
        with self.path.open(newline="", encoding="utf-8-sig") as file:
            rows = list(csv.reader(file))
        if not rows or [cell.strip().lower() for cell in rows[0]] != CSV_HEADER:
            raise LoadError(f"{self.path.name}: the first line must be {','.join(CSV_HEADER)}")
        bars: dict[date, Bar] = {}
        for number, row in enumerate(rows[1:], start=2):
            if not any(cell.strip() for cell in row):
                continue
            where = f"{self.path.name} line {number}"
            if len(row) != len(CSV_HEADER):
                raise LoadError(f"{where}: needs {len(CSV_HEADER)} values")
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
                raise LoadError(f"{where}: {day} appears twice")
            bars[day] = check_bar(Bar(day, open_, high, low, close, volume), where)
        return sorted(bars.values(), key=lambda bar: bar.date)


def check_series(market: str, bars: Sequence[Bar], now: datetime | None = None) -> list[str]:
    """Stops at dates that cannot be trading days. Returns warnings for a person to check."""
    today = (now or datetime.now(UTC)).astimezone(MARKET_ZONES[market]).date()
    warnings = []
    previous: Bar | None = None
    for bar in sorted(bars, key=lambda item: item.date):
        if bar.date.weekday() >= 5:
            raise LoadError(f"{bar.date} is a {bar.date:%A}: exchanges are closed")
        if bar.date > today:
            raise LoadError(f"{bar.date} is in the future")
        prices = (bar.open, bar.high, bar.low, bar.close)
        places = max(-int(price.normalize().as_tuple().exponent) for price in prices)
        if places > DECIMALS[market]:
            warnings.append(f"{bar.date}: a price has {places} decimals")
        if previous is not None and abs(bar.close / previous.close - 1) > MAX_MOVE:
            warnings.append(
                f"{bar.date}: close moved from {previous.close} to {bar.close} "
                "since the day before; check for a split or bonus issue"
            )
        previous = bar
    return warnings


def check_symbol(market: str, symbol: str) -> None:
    if market not in SYMBOLS:
        raise LoadError(f"Unknown market {market!r}: use india or us")
    if symbol not in SYMBOLS[market]:
        raise LoadError(f"{symbol!r} is not in the {market} company list (app/market_symbols.py)")


async def save_bars(
    session: AsyncSession,
    market: str,
    symbol: str,
    source: str,
    bars: Sequence[Bar],
    adjustment: str = "splits",
    *,
    replace: bool = False,
) -> int:
    """Adds the days that are new and replaces the ones already stored. Returns the count.

    Refuses bars whose adjustment differs from the bars already stored for the symbol,
    because mixing raw and adjusted prices draws a false jump where they meet.
    """
    if adjustment not in ADJUSTMENTS:
        raise LoadError(f"Unknown adjustment {adjustment!r}: use splits or raw")
    if not bars:
        return 0
    this_symbol = (MarketBar.market == market, MarketBar.symbol == symbol)
    if replace:
        await session.execute(delete(MarketBar).where(*this_symbol))
    stored = (
        await session.execute(
            select(MarketBar.adjustment, MarketBar.source).where(*this_symbol).distinct()
        )
    ).all()
    for stored_adjustment, stored_source in stored:
        if stored_adjustment != adjustment:
            raise LoadError(
                f"{symbol} is stored as {stored_adjustment}, not {adjustment}. "
                "Add --replace to delete its bars and load this file instead"
            )
        if stored_source != source:
            raise LoadError(
                f"{symbol} is stored from {stored_source!r}, not {source!r}. One company keeps "
                "one source: add --replace to delete its bars and load this file instead"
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
        }
        for bar in bars
    ]
    query = insert(MarketBar)
    query = query.on_conflict_do_update(
        index_elements=["market", "symbol", "date"],
        set_={
            name: query.excluded[name]
            for name in ("open", "high", "low", "close", "volume", "source", "adjustment")
        }
        | {"updated_at": func.now()},
    )
    # PostgreSQL takes up to 65,535 parameters in one statement.
    for start in range(0, len(rows), 5000):
        await session.execute(query, rows[start : start + 5000])
    await session.commit()
    return len(rows)


async def run(
    source: Source, market: str, symbol: str, adjustment: str = "splits", replace: bool = False
) -> int:
    check_symbol(market, symbol)
    bars = list(source.bars(market, symbol))
    for warning in check_series(market, bars):
        print(f"Warning: {warning}")
    engine = make_engine(get_settings().database_url.get_secret_value())
    try:
        async with async_sessionmaker(engine)() as session:
            return await save_bars(
                session, market, symbol, source.name, bars, adjustment, replace=replace
            )
    finally:
        await engine.dispose()


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m app.market_import", description=__doc__)
    adapters = parser.add_subparsers(dest="adapter", required=True)
    from_csv = adapters.add_parser("csv", help="Load one company from a CSV file")
    from_csv.add_argument("file", type=Path)
    from_csv.add_argument("--market", required=True, choices=sorted(SYMBOLS))
    from_csv.add_argument("--symbol", required=True, help="As in the company list, BSE:RELIANCE")
    from_csv.add_argument("--source", required=True, help="Where the file came from, shown")
    from_csv.add_argument(
        "--adjustment",
        choices=ADJUSTMENTS,
        default="splits",
        help="splits (default): adjusted for splits and bonus issues. raw: as traded",
    )
    from_csv.add_argument(
        "--replace",
        action="store_true",
        help="Delete the company's stored bars first, to change its source or adjustment",
    )
    args = parser.parse_args(argv)

    if not args.source.strip():
        parser.error("--source must name where the file came from")
    source = CsvSource(args.file, args.source.strip())
    try:
        count = asyncio.run(run(source, args.market, args.symbol, args.adjustment, args.replace))
    except (LoadError, OSError) as error:
        print(f"Not loaded: {error}")
        return 1
    print(f"Loaded {count} days for {args.symbol}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
