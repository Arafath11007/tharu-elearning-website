import asyncio
import re
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from pathlib import Path
from typing import Any

import pytest
from alembic import command
from httpx import AsyncClient
from sqlalchemy import make_url, text
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

from app import services
from app.market_import import Bar, CsvSource, LoadError, check_symbol, main, save_bars
from app.market_symbols import SYMBOLS
from app.models import MarketBar
from tests.conftest import API_DIR, DATABASE_URL, alembic_config, recreate_database

COMPANIES = API_DIR.parent / "web" / "lib" / "companies.ts"


def bar(day: date, close: str = "100") -> Bar:
    price = Decimal(close)
    return Bar(day, price, price + 1, price - 1, price, 1000)


async def store(session: AsyncSession, market: str, symbol: str, days: list[date]) -> None:
    await save_bars(session, market, symbol, "Test file", [bar(day) for day in days])


# The cutoff


def test_cutoff_is_31_days_before_today_in_the_market_zone() -> None:
    noon = datetime(2026, 12, 18, 12, tzinfo=UTC)
    assert services.latest_bar_date("india", noon) == date(2026, 11, 17)
    assert services.latest_bar_date("us", noon) == date(2026, 11, 17)


def test_cutoff_follows_each_market_midnight_not_utc() -> None:
    # 19:00 UTC is already the 19th in Kolkata (00:30), still the 18th in New York.
    evening = datetime(2026, 12, 18, 19, tzinfo=UTC)
    assert services.latest_bar_date("india", evening) == date(2026, 11, 18)
    assert services.latest_bar_date("us", evening) == date(2026, 11, 17)
    # 04:30 UTC on the 19th is 23:30 on the 18th in New York.
    late = datetime(2026, 12, 19, 4, 30, tzinfo=UTC)
    assert services.latest_bar_date("us", late) == date(2026, 11, 17)
    assert services.latest_bar_date("us", late + timedelta(hours=1)) == date(2026, 11, 18)


def test_cutoff_uses_new_york_daylight_time() -> None:
    # In July New York is UTC-4: 03:59 UTC is 23:59 the day before.
    assert services.latest_bar_date("us", datetime(2026, 7, 2, 3, 59, tzinfo=UTC)) == date(
        2026, 5, 31
    )
    assert services.latest_bar_date("us", datetime(2026, 7, 2, 4, 0, tzinfo=UTC)) == date(
        2026, 6, 1
    )


async def test_bars_newer_than_the_cutoff_are_never_returned(session: AsyncSession) -> None:
    now = datetime(2026, 12, 18, 19, tzinfo=UTC)  # India 19 Dec, US 18 Dec
    days = [date(2026, 11, 16), date(2026, 11, 17), date(2026, 11, 18), date(2026, 12, 17)]
    await store(session, "india", "BSE:TCS", days)
    await store(session, "us", "NASDAQ:AAPL", days)

    india = await services.get_market_bars(session, "india", "BSE:TCS", now)
    us = await services.get_market_bars(session, "us", "NASDAQ:AAPL", now)
    assert [item.date for item in india.bars] == days[:3]
    assert [item.date for item in us.bars] == days[:2]
    assert us.last_date == date(2026, 11, 17)


async def test_only_the_latest_bars_are_returned_oldest_first(
    session: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(services, "MAX_BARS", 3)
    days = [date(2026, 1, day) for day in range(1, 8)]
    await store(session, "india", "BSE:ITC", list(reversed(days)))
    result = await services.get_market_bars(session, "india", "BSE:ITC")
    assert [item.date for item in result.bars] == days[-3:]


# The endpoint


async def test_endpoint_returns_bars_with_source_and_currency(
    client: AsyncClient, session: AsyncSession
) -> None:
    await save_bars(
        session,
        "india",
        "BSE:M_M",
        "BSE bhavcopy",
        [Bar(date(2025, 3, 3), Decimal("10.5"), Decimal("11.25"), Decimal(10), Decimal(11), 42)],
    )
    response = await client.get("/api/v1/market/bars?market=india&symbol=BSE:M_M")
    assert response.status_code == 200
    assert response.json() == {
        "market": "india",
        "symbol": "BSE:M_M",
        "currency": "INR",
        "source": "BSE bhavcopy",
        "last_date": "2025-03-03",
        "bars": [
            {"date": "2025-03-03", "open": 10.5, "high": 11.25, "low": 10.0, "close": 11.0,
             "volume": 42},
        ],
    }  # fmt: skip


async def test_endpoint_returns_an_empty_list_without_data(
    client: AsyncClient, session: AsyncSession
) -> None:
    response = await client.get("/api/v1/market/bars", params={"market": "us", "symbol": "NYSE:KO"})
    assert response.status_code == 200
    assert response.json() == {
        "market": "us",
        "symbol": "NYSE:KO",
        "currency": "USD",
        "source": None,
        "last_date": None,
        "bars": [],
    }


@pytest.mark.parametrize(
    ("market", "symbol"),
    [("india", "BSE:NOPE"), ("us", "BSE:RELIANCE"), ("india", "bse:reliance"), ("us", "")],
)
async def test_endpoint_is_404_for_a_symbol_not_in_the_list(
    client: AsyncClient, session: AsyncSession, market: str, symbol: str
) -> None:
    response = await client.get("/api/v1/market/bars", params={"market": market, "symbol": symbol})
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.parametrize("query", ["market=both&symbol=BSE:TCS", "symbol=BSE:TCS", "market=india"])
async def test_endpoint_is_422_for_a_bad_query(client: AsyncClient, query: str) -> None:
    response = await client.get(f"/api/v1/market/bars?{query}")
    assert response.status_code == 422


# The symbol list


def company_symbols() -> dict[str, set[str]]:
    source = COMPANIES.read_text(encoding="utf-8")
    india, us = (
        source[source.index("india: {") : source.index("us: {")],
        source[source.index("us: {") :],
    )
    found = re.compile(r'symbol: "([^"]+)"')
    return {"india": set(found.findall(india)), "us": set(found.findall(us))}


@pytest.mark.skipif(not COMPANIES.exists(), reason="Needs the web app's company list")
def test_symbols_match_the_web_company_list() -> None:
    assert {market: set(symbols) for market, symbols in SYMBOLS.items()} == company_symbols()


# The CSV adapter


def write(tmp_path: Path, content: str) -> Path:
    path = tmp_path / "prices.csv"
    path.write_text(content, encoding="utf-8")
    return path


def test_csv_adapter_reads_and_sorts_days(tmp_path: Path) -> None:
    path = write(
        tmp_path,
        "\ufeffDate,Open,High,Low,Close,Volume\n"
        "2025-01-03,101,103,100.5,102,2000\n"
        "\n"
        "2025-01-02, 100.25 ,101,99,100,1500\n",
    )
    bars = CsvSource(path, "Hand file").bars("india", "BSE:TCS")
    assert bars == [
        Bar(date(2025, 1, 2), Decimal("100.25"), Decimal(101), Decimal(99), Decimal(100), 1500),
        Bar(date(2025, 1, 3), Decimal(101), Decimal(103), Decimal("100.5"), Decimal(102), 2000),
    ]


@pytest.mark.parametrize(
    ("content", "message"),
    [
        ("", "first line"),
        ("date,close\n", "first line"),
        ("date,open,high,low,close,volume\n2025-01-02,1,2,1\n", "line 2: needs 6"),
        ("date,open,high,low,close,volume\n02/01/2025,1,2,1,1,5\n", "line 2"),
        ("date,open,high,low,close,volume\n2025-01-02,1,2,x,1,5\n", "line 2"),
        ("date,open,high,low,close,volume\n2025-01-02,1,2,1,1,5.5\n", "line 2"),
        ("date,open,high,low,close,volume\n2025-01-02,NaN,2,1,1,5\n", "numbers"),
        ("date,open,high,low,close,volume\n2025-01-02,3,2,1,1,5\n", "high and low"),
        ("date,open,high,low,close,volume\n2025-01-02,0,2,0,1,5\n", "above 0"),
        ("date,open,high,low,close,volume\n2025-01-02,1,2,1,1,-5\n", "above 0"),
        (
            "date,open,high,low,close,volume\n2025-01-02,1,2,1,1,5\n2025-01-02,1,2,1,1,5\n",
            "line 3: 2025-01-02 appears twice",
        ),
    ],
)
def test_csv_adapter_refuses_bad_files(tmp_path: Path, content: str, message: str) -> None:
    with pytest.raises(LoadError, match=message):
        CsvSource(write(tmp_path, content), "Hand file").bars("india", "BSE:TCS")


def test_importer_refuses_symbols_outside_the_list() -> None:
    check_symbol("india", "BSE:TCS")
    with pytest.raises(LoadError, match="not in the us company list"):
        check_symbol("us", "BSE:TCS")


async def test_saving_twice_replaces_days_without_duplicates(session: AsyncSession) -> None:
    await store(session, "india", "BSE:TCS", [date(2025, 1, 2), date(2025, 1, 3)])
    await save_bars(session, "india", "BSE:TCS", "Corrected file", [bar(date(2025, 1, 3), "200")])
    rows = (await session.scalars(MarketBar.__table__.select().order_by("date"))).all()
    assert len(rows) == 2
    result = await services.get_market_bars(session, "india", "BSE:TCS")
    assert [(item.date, item.close) for item in result.bars] == [
        (date(2025, 1, 2), 100.0),
        (date(2025, 1, 3), 200.0),
    ]
    assert result.source == "Corrected file"


def test_command_line_loads_a_csv_file(
    tmp_path: Path, session: AsyncSession, monkeypatch: pytest.MonkeyPatch, capsys: Any
) -> None:
    monkeypatch.setattr("app.market_import.get_settings", lambda: _settings_with(DATABASE_URL))
    path = write(tmp_path, "date,open,high,low,close,volume\n2025-01-02,1,2,1,1.5,5\n")
    args = ["csv", str(path), "--market", "us", "--symbol", "NASDAQ:AAPL", "--source", "Hand file"]
    assert main(args) == 0
    assert "Loaded 1 days for NASDAQ:AAPL." in capsys.readouterr().out
    assert main([*args[:3], "india", *args[4:]]) == 1
    assert "not in the india company list" in capsys.readouterr().out


def _settings_with(url: str) -> Any:
    class Url:
        def get_secret_value(self) -> str:
            return url

    class Settings:
        database_url = Url()

    return Settings()


# The migration


def test_migration_maps_the_old_switch_and_goes_back() -> None:
    url = make_url(DATABASE_URL).set(database="edufex_chart_migration_test")
    address = url.render_as_string(hide_password=False)
    config = alembic_config(address)

    async def sql(*statements: str) -> list[Any]:
        engine = create_async_engine(address)
        async with engine.begin() as connection:
            results = [(await connection.execute(text(query))) for query in statements]
            rows = list(results[-1].all()) if results[-1].returns_rows else []
        await engine.dispose()
        return rows

    profile = (
        "INSERT INTO profiles (slug, status, name, headline, short_bio, story, vision, mission, "
        "years_trading, market_chart_enabled) VALUES ('{0}', 'draft', 'n', 'h', 'b', 's', 'v', "
        "'m', 1, {1})"
    )
    asyncio.run(recreate_database(address))
    command.upgrade(config, "0004")
    asyncio.run(sql(profile.format("on", "true"), profile.format("off", "false")))

    command.upgrade(config, "head")
    rows = asyncio.run(sql("SELECT slug, market_chart_source FROM profiles ORDER BY slug"))
    assert rows == [("off", "off"), ("on", "tradingview")]
    asyncio.run(sql("UPDATE profiles SET market_chart_source = 'own' WHERE slug = 'off'"))

    command.downgrade(config, "0004")
    rows = asyncio.run(sql("SELECT slug, market_chart_enabled FROM profiles ORDER BY slug"))
    assert rows == [("off", False), ("on", True)]
    command.downgrade(config, "base")
    command.upgrade(config, "head")
