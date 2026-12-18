"""The market companies, the market data settings, and sample prices for each company.

Sample prices are invented: a random walk around each company's base price in
companies.json, the same for the same symbol and end date every time. They end
more than 35 days before the seed runs, so the API shows them at once.
"""

import json
import random
import zlib
from dataclasses import asdict
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from pathlib import Path
from typing import Any

from sqlalchemy import insert, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.market_import import Bar
from app.models import MarketBar, MarketCompany, MarketDataSettings
from app.services import latest_bar_date

HERE = Path(__file__).parent
SAMPLE_SOURCE = "Sample data"
SAMPLE_DAYS = 260  # about a year of trading days


def companies() -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = json.loads((HERE / "companies.json").read_text("utf-8"))
    return rows


def sample_bars(symbol: str, base: float, end: date, days: int = SAMPLE_DAYS) -> list[Bar]:
    """Weekdays up to end, oldest first. Deterministic for the same arguments."""
    rng = random.Random(zlib.crc32(symbol.encode()))  # noqa: S311 - not for security
    weekdays: list[date] = []
    day = end
    while len(weekdays) < days:
        if day.weekday() < 5:
            weekdays.append(day)
        day -= timedelta(days=1)
    weekdays.reverse()

    def money(value: float) -> Decimal:
        return Decimal(f"{max(value, 0.05):.2f}")

    close = base * rng.uniform(0.85, 1.15)
    bars = []
    for day in weekdays:
        open_ = close * (1 + rng.gauss(0, 0.004))
        close = max(open_ * (1 + rng.gauss(0.0002, 0.014)), base * 0.3)
        o, c = money(open_), money(close)
        high = money(float(max(o, c)) * (1 + abs(rng.gauss(0, 0.006))))
        low = money(float(min(o, c)) * (1 - abs(rng.gauss(0, 0.006))))
        volume = int(rng.uniform(0.5, 1.5) * 2_000_000 * 100 / max(base, 1) + 1000)
        bars.append(Bar(day, o, max(high, o, c), min(low, o, c), c, volume))
    return bars


async def seed_market(session: AsyncSession, now: datetime | None = None) -> None:
    """Companies only into an empty list, so ones the teacher removed stay removed.

    Sample prices for each company that has none, and the settings row if missing.
    """
    now = now or datetime.now(UTC)
    if not await session.scalar(select(MarketDataSettings.id).limit(1)):
        session.add(MarketDataSettings())
    bases = {(row["market"], row["symbol"]): row["sample_base_price"] for row in companies()}
    if not await session.scalar(select(MarketCompany.id).limit(1)):
        for row in companies():
            values = {key: value for key, value in row.items() if key != "sample_base_price"}
            session.add(MarketCompany(**values))
    await session.flush()

    with_samples = set(
        (
            await session.execute(
                select(MarketBar.market, MarketBar.symbol).where(MarketBar.kind == "sample")
            )
        ).all()
    )
    # Copied first: each save commits, which can expire loaded rows.
    every = (
        await session.execute(
            select(MarketCompany.market, MarketCompany.symbol).order_by(MarketCompany.id)
        )
    ).all()
    rows = []
    for market, symbol in every:
        if (market, symbol) in with_samples:
            continue
        end = latest_bar_date(market, now) - timedelta(days=1)
        for bar in sample_bars(symbol, bases.get((market, symbol), 100), end):
            rows.append(
                {"market": market, "symbol": symbol, "kind": "sample", "source": SAMPLE_SOURCE,
                 "adjustment": "splits", **asdict(bar)}
            )  # fmt: skip
    if rows:
        await session.execute(insert(MarketBar), rows)  # sent in batches
    await session.commit()
