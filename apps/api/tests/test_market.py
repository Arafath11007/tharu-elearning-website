import asyncio
import logging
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
from app.market_import import (
    Bar,
    CsvSource,
    LoadError,
    check_series,
    find_company,
    main,
    parse_csv,
    save_bars,
)
from app.models import MarketBar, MarketCompany, MarketDataSettings
from app.seed.market import companies
from tests.conftest import DATABASE_URL, alembic_config, recreate_database

PROVIDER = {"provider_name": "Example Data Ltd", "attribution": "Prices: Example Data Ltd."}


async def add_market(session: AsyncSession, mode: str = "real") -> None:
    """The seeded companies, without sample prices, and the data mode."""
    for row in companies():
        session.add(MarketCompany(**{k: v for k, v in row.items() if k != "sample_base_price"}))
    licence = {
        "licence_reference": "Order 1",
        "licence_confirmed": True,
        "licence_expires_on": date(2099, 12, 31),
        "licence_india": True,
        "licence_us": True,
        "licence_confirmed_by": "teacher",
        "licence_confirmed_at": datetime(2026, 12, 1, tzinfo=UTC),
    } | PROVIDER
    session.add(MarketDataSettings(data_mode=mode, **(licence if mode == "real" else {})))
    await session.commit()


@pytest.fixture(autouse=True)
async def real_market(session: AsyncSession) -> None:
    await add_market(session)


def bar(day: date, close: str = "100") -> Bar:
    price = Decimal(close)
    return Bar(day, price, price + 1, price - 1, price, 1000)


async def store(session: AsyncSession, market: str, symbol: str, days: list[date]) -> None:
    await save_bars(session, market, symbol, "Test file", [bar(day) for day in days])


# The cutoff


def test_cutoff_is_one_constant_of_35_days() -> None:
    assert timedelta(days=35) == services.BAR_AGE


def test_cutoff_is_35_days_before_today_in_the_market_zone() -> None:
    noon = datetime(2026, 12, 18, 12, tzinfo=UTC)
    assert services.latest_bar_date("india", noon) == date(2026, 11, 13)
    assert services.latest_bar_date("us", noon) == date(2026, 11, 13)


def test_cutoff_follows_each_market_midnight_not_utc() -> None:
    # 19:00 UTC is already the 19th in Kolkata (00:30), still the 18th in New York.
    evening = datetime(2026, 12, 18, 19, tzinfo=UTC)
    assert services.latest_bar_date("india", evening) == date(2026, 11, 14)
    assert services.latest_bar_date("us", evening) == date(2026, 11, 13)
    # 04:30 UTC on the 19th is 23:30 on the 18th in New York.
    late = datetime(2026, 12, 19, 4, 30, tzinfo=UTC)
    assert services.latest_bar_date("us", late) == date(2026, 11, 13)
    assert services.latest_bar_date("us", late + timedelta(hours=1)) == date(2026, 11, 14)


def test_cutoff_uses_new_york_daylight_time() -> None:
    # In July New York is UTC-4: 03:59 UTC is 23:59 the day before.
    before = datetime(2026, 7, 2, 3, 59, tzinfo=UTC)
    assert services.latest_bar_date("us", before) == date(2026, 5, 27)
    assert services.latest_bar_date("us", before + timedelta(minutes=1)) == date(2026, 5, 28)


async def test_bars_newer_than_the_cutoff_are_never_returned(session: AsyncSession) -> None:
    now = datetime(2026, 12, 18, 19, tzinfo=UTC)  # India 19 Dec, US 18 Dec
    days = [date(2026, 11, 12), date(2026, 11, 13), date(2026, 11, 14), date(2026, 12, 17)]
    await store(session, "india", "BSE:TCS", days)
    await store(session, "us", "NASDAQ:AAPL", days)

    india = await services.get_market_bars(session, "india", "BSE:TCS", now)
    us = await services.get_market_bars(session, "us", "NASDAQ:AAPL", now)
    assert [item.date for item in india.bars] == days[:3]
    assert [item.date for item in us.bars] == days[:2]
    assert us.last_date == date(2026, 11, 13)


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
        "kind": "real",
        "source": "BSE bhavcopy",
        "provider_name": "Example Data Ltd",
        "attribution": None,
        "adjustment": "splits",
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
        "kind": "real",
        "source": None,
        "provider_name": "Example Data Ltd",
        "attribution": None,
        "adjustment": None,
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


@pytest.mark.parametrize(
    ("query", "field", "message"),
    [
        ("market=both&symbol=BSE:TCS", "market", "Choose india or us."),
        ("symbol=BSE:TCS", "market", "Choose india or us."),
        ("market=india", "symbol", "Choose a company from the list."),
    ],
)
async def test_endpoint_is_422_naming_the_bad_query_value(
    client: AsyncClient, query: str, field: str, message: str
) -> None:
    response = await client.get(f"/api/v1/market/bars?{query}")
    assert response.status_code == 422
    assert response.json()["error"]["fields"] == [{"field": field, "message": message}]


# The seeded companies


def isin_check_digit_is_right(isin: str) -> bool:
    digits = "".join(str(int(char, 36)) for char in isin)
    total = 0
    for position, digit in enumerate(reversed(digits)):
        value = int(digit) * (2 if position % 2 else 1)
        total += value - 9 if value > 9 else value
    return total % 10 == 0


def test_isins_are_well_formed_and_from_the_right_country() -> None:
    country = {"india": "IN", "us": "US"}
    known = [(row["market"], row["isin"]) for row in companies() if row["isin"]]
    assert len(known) >= 40
    for market, isin in known:
        assert re.fullmatch(r"[A-Z]{2}[A-Z0-9]{9}\d", isin), isin
        assert isin.startswith(country[market]), isin
        assert isin_check_digit_is_right(isin), isin
    assert len({isin for _, isin in known}) == len(known)
    assert isin_check_digit_is_right("US0378331005")  # Apple, as published
    assert not isin_check_digit_is_right("US0378331006")


# Validation

WEEKDAY = date(2025, 1, 2)  # a Thursday


def test_series_refuses_weekend_dates() -> None:
    with pytest.raises(
        LoadError, match="4 Jan 2025 is a Saturday. Exchanges are closed then, so remove that line"
    ):
        check_series("india", [bar(WEEKDAY), bar(date(2025, 1, 4))])
    with pytest.raises(LoadError, match="Sunday"):
        check_series("us", [bar(date(2025, 1, 5))])


def test_series_refuses_future_dates_in_the_market_zone() -> None:
    # 20:00 UTC on Thursday 17 Dec is Friday 18 Dec in Kolkata, still Thursday in New York.
    now = datetime(2026, 12, 17, 20, tzinfo=UTC)
    warnings = check_series("india", [bar(date(2026, 12, 18))], now)
    assert warnings == [
        "1 days are after 13 Nov 2026, newer than the 35-day limit. "
        "They are stored and show on the site once they are old enough."
    ]
    with pytest.raises(LoadError, match="18 Dec 2026 is in the future. Remove that line"):
        check_series("us", [bar(date(2026, 12, 18))], now)


def test_series_warns_on_large_moves_and_extra_decimals() -> None:
    bars = [
        bar(WEEKDAY, "100"),
        bar(date(2025, 1, 3), "139"),  # +39 %: fine
        bar(date(2025, 1, 6), "69"),  # about -50 %: a split?
        bar(date(2025, 1, 7), "69.125"),
    ]
    warnings = check_series("india", bars)
    assert len(warnings) == 2
    assert warnings[0].startswith("6 Jan 2025: the close moved from 139 to 69")
    assert warnings[1] == "7 Jan 2025: a price has 3 decimals; usual is 2."
    assert check_series("us", bars[3:]) == []
    assert check_series("us", [bar(WEEKDAY, "1.12345")]) == [
        "2 Jan 2025: a price has 5 decimals; usual is 4."
    ]


# The CSV adapter


def write(tmp_path: Path, content: str) -> Path:
    path = tmp_path / "prices.csv"
    path.write_text(content, encoding="utf-8")
    return path


async def test_csv_adapter_reads_and_sorts_days(tmp_path: Path) -> None:
    path = write(
        tmp_path,
        "\ufeffDate,Open,High,Low,Close,Volume\n"
        "2025-01-03,101,103,100.5,102,2000\n"
        "\n"
        "2025-01-02, 100.25 ,101,99,100,1500\n",
    )
    company = MarketCompany(market="india", symbol="BSE:TCS")
    bars = await CsvSource(path, "Hand file").bars(company)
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
        (
            "date,open,high,low,close,volume\n2025-01-02,1,2,x,1,5\n",
            "line 2, low: 'x' is not a number",
        ),
        ("date,open,high,low,close,volume\n2025-01-02,1,2,1,1,5.5\n", "line 2"),
        ("date,open,high,low,close,volume\n2025-01-02,NaN,2,1,1,5\n", "line 2, open: 'NaN' is not"),
        (
            "date,open,high,low,close,volume\n2025-01-02,1,2,1,1,5.5\n",
            "line 2, volume: must be a whole",
        ),
        ("date,open,high,low,close,volume\n02/01/2025,1,2,1,1,5\n", "line 2, date: write it as"),
        ("date,open,high,low,close,volume\n2025-01-02,3,2,1,1,5\n", "high and low"),
        ("date,open,high,low,close,volume\n2025-01-02,0,2,0,1,5\n", "above 0"),
        ("date,open,high,low,close,volume\n2025-01-02,1,2,1,1,-5\n", "above 0"),
        (
            "date,open,high,low,close,volume\n2025-01-02,1,2,1,1,5\n2025-01-02,1,2,1,1,5\n",
            "line 3: 2 Jan 2025 appears twice",
        ),
    ],
)
def test_csv_adapter_refuses_bad_files(tmp_path: Path, content: str, message: str) -> None:
    with pytest.raises(LoadError, match=message):
        parse_csv(write(tmp_path, content).read_text("utf-8"), "prices.csv")


async def test_importer_refuses_symbols_outside_the_list(session: AsyncSession) -> None:
    assert (await find_company(session, "india", "BSE:TCS")).name == "Tata Consultancy Services"
    with pytest.raises(LoadError, match="not in the us company list. Add it in the admin"):
        await find_company(session, "us", "BSE:TCS")
    with pytest.raises(LoadError, match="Unknown market"):
        await find_company(session, "both", "BSE:TCS")


async def test_saving_twice_replaces_days_without_duplicates(session: AsyncSession) -> None:
    await store(session, "india", "BSE:TCS", [date(2025, 1, 2), date(2025, 1, 3)])
    await save_bars(session, "india", "BSE:TCS", "Test file", [bar(date(2025, 1, 3), "200")])
    rows = (await session.scalars(MarketBar.__table__.select().order_by("date"))).all()
    assert len(rows) == 2
    result = await services.get_market_bars(session, "india", "BSE:TCS")
    assert [(item.date, item.close) for item in result.bars] == [
        (date(2025, 1, 2), 100.0),
        (date(2025, 1, 3), 200.0),
    ]
    assert result.source == "Test file"


async def test_one_symbol_keeps_one_source_unless_replaced(session: AsyncSession) -> None:
    await save_bars(session, "india", "BSE:TCS", "Source A", [bar(WEEKDAY), bar(date(2025, 1, 3))])
    with pytest.raises(
        LoadError,
        match='came from "Source A", not "Source B". One company keeps one source. To switch, '
        "upload again with",
    ):
        await save_bars(session, "india", "BSE:TCS", "Source B", [bar(date(2025, 1, 3))])
    await save_bars(session, "india", "BSE:ITC", "Source B", [bar(WEEKDAY)])  # other symbol
    await save_bars(session, "india", "BSE:TCS", "Source B", [bar(date(2025, 1, 6))], replace=True)
    result = await services.get_market_bars(session, "india", "BSE:TCS")
    assert result.source == "Source B"
    assert [item.date for item in result.bars] == [date(2025, 1, 6)]


async def test_a_refused_replace_keeps_the_stored_bars(session: AsyncSession) -> None:
    await save_bars(session, "india", "BSE:TCS", "Source A", [bar(WEEKDAY)])
    with pytest.raises(LoadError):
        await save_bars(
            session, "india", "BSE:TCS", "Source B", [bar(WEEKDAY)], "bad", replace=True
        )
    await session.rollback()
    result = await services.get_market_bars(session, "india", "BSE:TCS")
    assert result.source == "Source A"


async def test_an_import_in_another_adjustment_mode_is_refused(session: AsyncSession) -> None:
    await save_bars(session, "india", "BSE:TCS", "File", [bar(WEEKDAY)], "raw")
    with pytest.raises(
        LoadError, match='are "As traded, not adjusted", and this file says "Adjusted for splits'
    ):
        await save_bars(session, "india", "BSE:TCS", "File", [bar(date(2025, 1, 3))])
    await save_bars(session, "india", "BSE:ITC", "File", [bar(WEEKDAY)])  # other symbol: fine
    await save_bars(session, "india", "BSE:TCS", "File", [bar(date(2025, 1, 3))], "raw")
    result = await services.get_market_bars(session, "india", "BSE:TCS")
    assert result.adjustment == "raw"
    assert len(result.bars) == 2


def test_command_line_loads_a_csv_file(
    tmp_path: Path, session: AsyncSession, monkeypatch: pytest.MonkeyPatch, capsys: Any
) -> None:
    monkeypatch.setattr("app.market_import.get_settings", lambda: _settings_with(DATABASE_URL))
    path = write(tmp_path, "date,open,high,low,close,volume\n2025-01-02,1,2,1,1.5,5\n")
    args = ["csv", str(path), "--market", "us", "--symbol", "NASDAQ:AAPL",
            "--attribution", "Prices: hand file", "--source", "Hand file"]  # fmt: skip
    assert main(args) == 0
    assert "Loaded 1 days for NASDAQ:AAPL." in capsys.readouterr().out
    assert main([*args[:3], "india", *args[4:]]) == 1
    assert "not in the india company list" in capsys.readouterr().out
    assert main([*args, "--adjustment", "raw"]) == 1
    assert '"Adjusted for splits and bonus issues (not dividends)"' in capsys.readouterr().out
    other = [*args[:-1], "Another file"]
    assert main(other) == 1
    assert 'not "Another file"' in capsys.readouterr().out
    assert main([*other, "--replace"]) == 0
    assert "Loaded 1 days" in capsys.readouterr().out

    weekend = write(tmp_path, "date,open,high,low,close,volume\n2025-01-04,1,2,1,1.5,5\n")
    assert main(["csv", str(weekend), *args[2:]]) == 1
    assert "Saturday" in capsys.readouterr().out
    args = [*args[:-1], "Hand file", "--replace"]

    jump = write(
        tmp_path,
        "date,open,high,low,close,volume\n2025-01-02,1,2,1,1.5,5\n2025-01-03,3,3,3,3,5\n",
    )
    assert main(["csv", str(jump), *args[2:]]) == 0
    out = capsys.readouterr().out
    assert "Warning: 3 Jan 2025: the close moved" in out
    assert "Loaded 2 days" in out


async def test_bars_requests_are_logged_without_query_or_address(
    client: AsyncClient, session: AsyncSession, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.DEBUG)
    response = await client.get(
        "/api/v1/market/bars",
        params={"market": "india", "symbol": "BSE:RELIANCE"},
        headers={"X-Forwarded-For": "203.0.113.9", "User-Agent": "visitor-agent"},
    )
    assert response.status_code == 200
    # httpx is the test's own client; everything else is the server.
    server = "\n".join(r.getMessage() for r in caplog.records if r.name != "httpx")
    assert "GET /api/v1/market/bars 200" in server
    for detail in ("RELIANCE", "symbol=", "203.0.113.9", "127.0.0.1", "visitor-agent"):
        assert detail not in server
    assert logging.getLogger("uvicorn.access").disabled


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
