"""Loads daily prices into market_bars for our own market chart.

Each place prices come from is a source adapter: an object with a name and a
bars() method. Only the CSV adapter exists so far; the adapters for real data
sources follow once the owner has chosen from docs/modules/market-chart/data-sources.md.

Run, inside the api container or in apps/api:
    uv run python -m app.market_import csv --market india --symbol BSE:RELIANCE \\
        --source "BSE bhavcopy" prices.csv

The CSV has the header date,open,high,low,close,volume and one trading day per line,
with dates as YYYY-MM-DD. Loading a day again replaces that day's prices.
"""

import argparse
import asyncio
import csv
import logging
from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from datetime import date
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Protocol

from sqlalchemy import func
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.config import get_settings
from app.db import make_engine
from app.market_symbols import SYMBOLS
from app.models import MarketBar

logger = logging.getLogger("edufex")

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
                open_, high, low, close = (Decimal(cell.strip()) for cell in row[1:5])
                volume = int(row[5].strip())
            except (ValueError, InvalidOperation) as error:
                raise LoadError(f"{where}: {error}") from None
            if not all(price.is_finite() for price in (open_, high, low, close)):
                raise LoadError(f"{where}: prices must be numbers")
            if day in bars:
                raise LoadError(f"{where}: {day} appears twice")
            bars[day] = check_bar(Bar(day, open_, high, low, close, volume), where)
        return sorted(bars.values(), key=lambda bar: bar.date)


def check_symbol(market: str, symbol: str) -> None:
    if market not in SYMBOLS:
        raise LoadError(f"Unknown market {market!r}: use india or us")
    if symbol not in SYMBOLS[market]:
        raise LoadError(f"{symbol!r} is not in the {market} company list (app/market_symbols.py)")


async def save_bars(
    session: AsyncSession, market: str, symbol: str, source: str, bars: Sequence[Bar]
) -> int:
    """Adds the days that are new and replaces the ones already stored. Returns the count."""
    if not bars:
        return 0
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
        }
        for bar in bars
    ]
    query = insert(MarketBar)
    query = query.on_conflict_do_update(
        index_elements=["market", "symbol", "date"],
        set_={
            name: query.excluded[name]
            for name in ("open", "high", "low", "close", "volume", "source")
        }
        | {"updated_at": func.now()},
    )
    # PostgreSQL takes up to 65,535 parameters in one statement.
    for start in range(0, len(rows), 5000):
        await session.execute(query, rows[start : start + 5000])
    await session.commit()
    return len(rows)


async def run(source: Source, market: str, symbol: str) -> int:
    check_symbol(market, symbol)
    bars = list(source.bars(market, symbol))
    engine = make_engine(get_settings().database_url.get_secret_value())
    try:
        async with async_sessionmaker(engine)() as session:
            return await save_bars(session, market, symbol, source.name, bars)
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
    args = parser.parse_args(argv)

    if not args.source.strip():
        parser.error("--source must name where the file came from")
    source = CsvSource(args.file, args.source.strip())
    try:
        count = asyncio.run(run(source, args.market, args.symbol))
    except (LoadError, OSError) as error:
        print(f"Not loaded: {error}")
        return 1
    print(f"Loaded {count} days for {args.symbol}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
