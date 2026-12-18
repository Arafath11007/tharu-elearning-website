"""Companies and market data edited in the admin, sample and real prices, upload and fetch."""

import asyncio
import html
import json
import logging
import re
from collections.abc import Callable
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from typing import Any

import httpx
import pytest
from alembic import command
from fastapi import FastAPI
from httpx import AsyncClient
from pydantic import SecretStr
from sqlalchemy import delete, func, make_url, select, text, update
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

from app import key_box, market_fetch, services
from app.admin.views import FETCHES, isin_is_valid, licence_notice
from app.market_import import Bar, save_bars
from app.models import MarketBar, MarketCompany, MarketDataSettings
from app.seed.market import SAMPLE_SOURCE, companies, sample_bars, seed_market
from tests.conftest import DATABASE_URL, alembic_config, recreate_database
from tests.test_admin import edit, form_values

NOW = datetime(2026, 12, 18, 12, tzinfo=UTC)
KEY = "secret-key-123"
SECRET = "s" * 32  # the test settings' SECRET_KEY
SEALED = key_box.encrypt(KEY, SECRET)
LICENCE = {
    "data_mode": "real",
    "provider_name": "Example Data Ltd",
    "attribution": "Prices: Example Data Ltd.",
    "licence_reference": "Order 1",
    "licence_confirmed": True,
    "licence_expires_on": date(2099, 12, 31),
    "licence_india": True,
    "licence_us": True,
    "licence_confirmed_by": "teacher",
    "licence_confirmed_at": NOW,
}


async def settings_row(session: AsyncSession) -> MarketDataSettings:
    row: MarketDataSettings | None = await session.scalar(select(MarketDataSettings))
    assert row is not None
    return row


async def set_settings(session: AsyncSession, **values: Any) -> None:
    row = await settings_row(session)
    for name, value in values.items():
        setattr(row, name, value)
    await session.commit()


async def bar_count(session: AsyncSession, kind: str | None = None) -> int:
    query = select(func.count(MarketBar.id))
    if kind:
        query = query.where(MarketBar.kind == kind)
    return await session.scalar(query) or 0


@pytest.fixture
async def market(session: AsyncSession) -> AsyncSession:
    await seed_market(session, NOW)
    return session


# Companies


async def test_companies_endpoint_lists_the_kind_served_per_market(
    client: AsyncClient, market: AsyncSession
) -> None:
    body = (await client.get("/api/v1/market/companies")).json()
    assert [item["symbol"] for item in body["items"]] == ["SAMPLE:A", "SAMPLE:B", "SAMPLE:C",
            "SAMPLE:D"] * 2  # fmt: skip
    assert body["items"][0] == {
        "market": "india",
        "symbol": "SAMPLE:A",
        "name": "Sample company A",
        "exchange": "Sample",
        "kind": "sample",
    }
    real = (await client.get("/api/v1/market/companies?kind=real")).json()["items"]
    assert len(real) == 44 and real[0]["symbol"] == "BSE:ASIANPAINT"
    assert all(item["kind"] == "real" for item in real) and "isin" not in real[0]

    # Real mode with only the US licensed: India stays on sample companies.
    await set_settings(market, **(LICENCE | {"licence_india": False}))
    items = (await client.get("/api/v1/market/companies")).json()["items"]
    assert [item["kind"] for item in items] == ["sample"] * 4 + ["real"] * 22
    sample = (await client.get("/api/v1/market/companies?market=us&kind=sample")).json()
    assert len(sample["items"]) == 4


async def test_companies_endpoint_hides_and_orders(
    client: AsyncClient, market: AsyncSession
) -> None:
    await set_settings(market, **LICENCE)
    company = await market.scalar(select(MarketCompany).where(MarketCompany.symbol == "NYSE:KO"))
    assert company is not None
    company.active = False
    company_us = await market.scalar(
        select(MarketCompany).where(MarketCompany.symbol == "NASDAQ:AAPL")
    )
    assert company_us is not None
    company_us.sort_order = 1
    await market.commit()
    us = (await client.get("/api/v1/market/companies?market=us")).json()["items"]
    assert len(us) == 21
    assert us[0]["symbol"] == "NASDAQ:AAPL"
    assert "NYSE:KO" not in [item["symbol"] for item in us]
    hidden = await client.get("/api/v1/market/bars", params={"market": "us", "symbol": "NYSE:KO"})
    assert hidden.status_code == 404


@pytest.mark.parametrize(("query", "field"), [("market=both", "market"), ("kind=fake", "kind")])
async def test_companies_endpoint_rejects_unknown_values(
    client: AsyncClient, query: str, field: str
) -> None:
    response = await client.get(f"/api/v1/market/companies?{query}")
    assert response.status_code == 422
    assert response.json()["error"]["fields"][0]["field"] == field


async def test_empty_company_list(client: AsyncClient, session: AsyncSession) -> None:
    assert (await client.get("/api/v1/market/companies")).json() == {"items": []}


def test_seeded_companies_match_the_web_list_they_came_from() -> None:
    rows = companies()
    assert len({(row["market"], row["symbol"]) for row in rows}) == len(rows) == 44
    for row in rows:
        assert row["symbol"].split(":")[0] in ("BSE", "NASDAQ", "NYSE")
        assert row["exchange_label"] in ("BSE", "Nasdaq", "NYSE")
        assert row["isin"] is None or isin_is_valid(row["isin"])
    missing = [row["name"] for row in rows if row["isin"] is None]
    assert missing == ["Kotak Mahindra Bank"]
    bajaj = next(row for row in rows if row["symbol"] == "BSE:BAJFINANCE")
    assert bajaj["isin"] == "INE296A01032"


# Sample prices


async def test_seed_adds_sample_prices_only_to_invented_companies(
    client: AsyncClient, market: AsyncSession
) -> None:
    assert await bar_count(market, "sample") == 8 * 260
    symbols = set(await market.scalars(select(MarketBar.symbol).where(MarketBar.kind == "sample")))
    assert symbols == {"SAMPLE:A", "SAMPLE:B", "SAMPLE:C", "SAMPLE:D"}
    body = (await client.get("/api/v1/market/bars?market=india&symbol=SAMPLE:D")).json()
    assert body["kind"] == "sample"
    assert body["source"] == SAMPLE_SOURCE
    assert body["provider_name"] is None and body["attribution"] is None
    assert len(body["bars"]) == 260
    cutoff = services.latest_bar_date("india", datetime.now(UTC))
    assert date.fromisoformat(body["last_date"]) < cutoff
    assert all(date.fromisoformat(bar["date"]).weekday() < 5 for bar in body["bars"])
    assert all(bar["low"] <= min(bar["open"], bar["close"]) for bar in body["bars"])
    closes = [bar["close"] for bar in body["bars"]]
    assert min(closes) > 0.3 * 1000 and max(closes) < 4 * 1000
    # A real company in sample mode is not served.
    real = await client.get("/api/v1/market/bars?market=india&symbol=BSE:RELIANCE")
    assert real.status_code == 404


async def test_sample_companies_are_invented(market: AsyncSession) -> None:
    rows = (await market.scalars(select(MarketCompany).where(MarketCompany.is_sample))).all()
    assert len(rows) == 8
    for row in rows:
        assert row.symbol.startswith("SAMPLE:") and row.isin is None
        assert row.name.startswith("Sample company ") and row.exchange_label == "Sample"
    market.add(MarketCompany(market="us", symbol="NYSE:X", name="X", exchange_label="NYSE",
                             is_sample=True))  # fmt: skip
    with pytest.raises(Exception, match="sample_symbol"):
        await market.commit()
    await market.rollback()


def test_sample_prices_are_deterministic() -> None:
    end = date(2026, 11, 2)
    first = sample_bars("india:SAMPLE:A", 100, end)
    assert first == sample_bars("india:SAMPLE:A", 100, end)
    assert first != sample_bars("us:SAMPLE:A", 100, end)
    assert first[-1].date == end and len(first) == 260


async def test_seed_twice_changes_nothing_and_keeps_removed_companies_out(
    market: AsyncSession,
) -> None:
    await market.execute(delete(MarketCompany).where(MarketCompany.symbol == "NYSE:PFE"))
    await market.commit()
    await seed_market(market, NOW + timedelta(days=40))
    assert await market.scalar(select(func.count(MarketCompany.id))) == 43 + 8
    assert await bar_count(market, "sample") == 8 * 260
    assert await market.scalar(select(func.count(MarketDataSettings.id))) == 1


async def test_real_companies_never_get_sample_prices(market: AsyncSession) -> None:
    market.add(MarketCompany(market="us", symbol="NYSE:IBM", name="IBM", exchange_label="NYSE"))
    await market.commit()
    await seed_market(market, NOW)
    count = await market.scalar(
        select(func.count(MarketBar.id)).where(MarketBar.symbol == "NYSE:IBM")
    )
    assert count == 0


async def test_real_mode_serves_real_prices_with_their_own_attribution(
    client: AsyncClient, market: AsyncSession
) -> None:
    await set_settings(market, **LICENCE)
    query = "/api/v1/market/bars?market=india&symbol=BSE:RELIANCE"
    body = (await client.get(query)).json()
    assert body["kind"] == "real"
    assert body["bars"] == [] and body["attribution"] is None
    assert body["provider_name"] == "Example Data Ltd"

    bars = [Bar(date(2025, 1, 2), Decimal(1), Decimal(2), Decimal(1), Decimal(1), 5)]
    await save_bars(market, "india", "BSE:RELIANCE", "Hand file", bars,
                    attribution="Prices: BSE Ltd.")  # fmt: skip
    body = (await client.get(query)).json()
    assert body["source"] == "Hand file" and body["attribution"] == "Prices: BSE Ltd."
    sample = await client.get("/api/v1/market/bars?market=india&symbol=SAMPLE:A")
    assert sample.status_code == 404

    await set_settings(market, data_mode="sample")
    assert (await client.get(query)).status_code == 404


@pytest.mark.parametrize(
    ("change", "india", "us"),
    [
        ({}, "real", "real"),
        ({"licence_india": False}, "sample", "real"),
        ({"licence_us": False}, "real", "sample"),
        ({"licence_expires_on": date(2026, 12, 17)}, "sample", "sample"),
        ({"licence_expires_on": date(2026, 12, 18)}, "real", "real"),  # its last day
        ({"licence_confirmed": False}, "sample", "sample"),
        ({"data_mode": "sample"}, "sample", "sample"),
    ],
)
def test_served_kind_follows_mode_expiry_and_markets(
    change: dict[str, Any], india: str, us: str
) -> None:
    settings = MarketDataSettings(**(LICENCE | change))
    assert services.served_kind(settings, "india", NOW) == india
    assert services.served_kind(settings, "us", NOW) == us
    assert services.served_kind(None, "us", NOW) == "sample"


def test_expiry_is_counted_in_each_market_zone() -> None:
    # 20:00 UTC on 18 Dec: already the 19th in India, still the 18th in New York.
    settings = MarketDataSettings(**(LICENCE | {"licence_expires_on": date(2026, 12, 18)}))
    evening = datetime(2026, 12, 18, 20, tzinfo=UTC)
    assert services.served_kind(settings, "india", evening) == "sample"
    assert services.served_kind(settings, "us", evening) == "real"


@pytest.mark.parametrize(
    "missing",
    ["licence_expires_on", "licence_confirmed_by", "licence_confirmed_at", "markets", "all"],
)
async def test_database_refuses_real_mode_without_the_licence(
    market: AsyncSession, missing: str
) -> None:
    values: dict[str, Any] = dict(LICENCE)
    if missing == "markets":
        values |= {"licence_india": False, "licence_us": False}
    elif missing == "all":
        values = {"data_mode": "real"}
    else:
        values[missing] = None
    row = await settings_row(market)
    for name, value in values.items():
        setattr(row, name, value)
    with pytest.raises(Exception, match="real_needs_licence"):
        await market.commit()
    await market.rollback()


async def test_no_api_response_contains_the_api_key(
    client: AsyncClient, market: AsyncSession, seeded: AsyncSession
) -> None:
    await set_settings(market, **LICENCE, api_key=SEALED)
    paths = [
        "/api/v1/profile",
        "/api/v1/market/companies",
        "/api/v1/market/bars?market=us&symbol=NASDAQ:AAPL",
        "/openapi.json",
    ]
    for path in paths:
        response = await client.get(path)
        assert response.status_code == 200, path
        assert KEY not in response.text and "api_key" not in response.text, path


# Admin: companies


async def test_admin_adds_a_company_and_refreshes_the_site(
    app: FastAPI,
    admin: AsyncClient,
    client: AsyncClient,
    market: AsyncSession,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    refreshes: list[bool] = []
    monkeypatch.setattr(app.state.revalidator, "trigger", lambda: refreshes.append(True))
    page = (await admin.get("/admin/market-company/create")).text
    assert "Chart symbol" in page and "check it twice" in page
    data = form_values(page) | {
        "name": "IBM",
        "market": "us",
        "symbol": " nyse:ibm ",
        "exchange_label": "NYSE",
        "isin": "us4592001014",
        "active": "y",
        "sort_order": "",
    }
    response = await admin.post("/admin/market-company/create", data=data)
    assert response.status_code == 302, response.text
    assert refreshes == [True]
    items = (await client.get("/api/v1/market/companies?market=us&kind=real")).json()["items"]
    assert items[-1] == {"market": "us", "symbol": "NYSE:IBM", "name": "IBM", "exchange": "NYSE",
                         "kind": "real"}  # fmt: skip
    row = await market.scalar(select(MarketCompany).where(MarketCompany.symbol == "NYSE:IBM"))
    assert row is not None and row.isin == "US4592001014"


@pytest.mark.parametrize(
    ("change", "field", "message"),
    [
        ({"symbol": "RELIANCE"}, "symbol", "Write it like BSE:RELIANCE"),
        ({"symbol": "LSE:VOD"}, "symbol", "Write it like BSE:RELIANCE"),
        ({"symbol": "NYSE:KO"}, "symbol", "BSE and NSE companies belong to India"),
        ({"isin": "INE002A01019"}, "isin", "not a valid ISIN"),
        ({"isin": "INE002A0101"}, "isin", "not a valid ISIN"),
        ({"isin": "US0378331005"}, "isin", "Indian ISINs start with IN"),
        ({"name": ""}, "name", "This field is required."),
    ],
)
async def test_admin_refuses_invalid_companies(
    admin: AsyncClient, market: AsyncSession, change: dict[str, str], field: str, message: str
) -> None:
    response = await edit(admin, "market-company/edit/16", change=change)  # Reliance
    assert response.status_code == 400
    assert message in response.text, re.findall(r'field-error">([^<]*)', response.text)
    row = await market.get(MarketCompany, 16)
    assert row is not None
    await market.refresh(row)
    assert row.symbol == "BSE:RELIANCE" and row.isin == "INE002A01018"


async def test_admin_refuses_a_second_company_with_the_same_symbol(
    admin: AsyncClient, market: AsyncSession
) -> None:
    page = (await admin.get("/admin/market-company/create")).text
    data = form_values(page) | {
        "name": "Again",
        "market": "india",
        "symbol": "BSE:TCS",
        "exchange_label": "BSE",
    }
    response = await admin.post("/admin/market-company/create", data=data)
    assert response.status_code == 400
    assert "already in the list" in response.text


async def test_admin_shows_sample_companies_and_keeps_their_symbol(
    admin: AsyncClient, market: AsyncSession
) -> None:
    listing = (await admin.get("/admin/market-company/list?pageSize=100")).text
    assert "Invented (sample prices)" in listing and "Real" in listing
    sample = await market.scalar(
        select(MarketCompany).where(MarketCompany.is_sample, MarketCompany.market == "us")
    )
    assert sample is not None
    path = f"market-company/edit/{sample.id}"
    page = (await admin.get(f"/admin/{path}")).text
    assert "An invented company" in page and "Upload real prices" not in page
    change = {"name": "Sample company Z", "symbol": "NYSE:KO", "isin": "US1912161007"}
    assert (await edit(admin, path, change=change)).status_code == 302
    await market.refresh(sample)
    assert (sample.name, sample.symbol, sample.isin) == ("Sample company Z", "SAMPLE:A", None)
    refused = await admin.post(
        f"/admin/market-company/action/upload-prices?pks={sample.id}",
        data={"source": "x", "attribution": "x", "adjustment": "splits"},
        files={"file": ("prices.csv", CSV, "text/csv")},
    )
    assert refused.status_code == 400 and "an invented sample company" in refused.text


async def test_admin_keeps_sample_symbols_for_sample_companies(
    admin: AsyncClient, market: AsyncSession
) -> None:
    response = await edit(admin, "market-company/edit/16", change={"symbol": "SAMPLE:Q"})
    assert response.status_code == 400
    assert "SAMPLE: is kept for the invented sample companies" in response.text


async def test_admin_hides_and_reorders_companies_and_never_deletes_them(
    admin: AsyncClient, client: AsyncClient, market: AsyncSession
) -> None:
    values = form_values((await admin.get("/admin/market-company/edit/1")).text)
    del values["active"]
    values["sort_order"] = ["5"]
    assert (await admin.post("/admin/market-company/edit/1", data=values)).status_code == 302
    items = (await client.get("/api/v1/market/companies?market=india")).json()["items"]
    assert "BSE:ASIANPAINT" not in [item["symbol"] for item in items]
    assert (await admin.get("/admin/market-company/list")).status_code == 200
    assert "delete" not in (await admin.get("/admin/market-company/list")).text.lower()


def test_isin_check_digit() -> None:
    assert isin_is_valid("US0378331005")  # Apple
    assert isin_is_valid("INE002A01018")  # Reliance
    assert not isin_is_valid("US0378331006")
    assert not isin_is_valid("us0378331005")


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"symbol": "probe test"}, "Write it like BSE:RELIANCE"),
        ({"symbol": "SAMPLE:X"}, "SAMPLE: is kept for the invented sample companies"),
        ({"symbol": "NASDAQ:PRB"}, "BSE and NSE companies belong to India"),
        ({"isin": "INE002A01019"}, "This is not a valid ISIN"),
        ({"isin": "US0378331005"}, "Indian ISINs start with IN."),
        ({"symbol": "BSE:TCS"}, "Not saved: this symbol is already in the list for this market"),
    ],
)
async def test_admin_create_shows_the_real_field_error(
    admin: AsyncClient, market: AsyncSession, change: dict[str, str], message: str
) -> None:
    page = (await admin.get("/admin/market-company/create")).text
    data = form_values(page) | {
        "name": "Probe Two", "market": "india", "symbol": "BSE:PROBE", "exchange_label": "BSE",
    } | change  # fmt: skip
    response = await admin.post("/admin/market-company/create", data=data)
    assert response.status_code == 400
    errors = re.findall(r'field-error">([^<]*)', response.text)
    assert len(errors) == 1 and message in html.unescape(errors[0]), errors
    if "already" not in message:
        assert "already in the list" not in response.text
    count = await market.scalar(select(func.count(MarketCompany.id)))
    assert count == 52


async def test_admin_edit_refuses_a_duplicate_symbol(
    admin: AsyncClient, market: AsyncSession
) -> None:
    response = await edit(admin, "market-company/edit/16", change={"symbol": "BSE:TCS"})
    assert response.status_code == 400
    assert "already in the list for this market" in response.text


async def test_a_new_company_starts_shown(admin: AsyncClient, market: AsyncSession) -> None:
    page = (await admin.get("/admin/market-company/create")).text
    tag = re.search(r'<input[^>]*name="active"[^>]*>', page)
    assert tag and "checked" in tag.group(0)


async def test_sample_company_fields_are_shown_as_fixed(
    admin: AsyncClient, market: AsyncSession
) -> None:
    sample = await market.scalar(select(MarketCompany).where(MarketCompany.is_sample))
    assert sample is not None
    page = (await admin.get(f"/admin/market-company/edit/{sample.id}")).text
    for name in ("symbol", "isin"):
        tag = re.search(rf'<input[^>]*name="{name}"[^>]*>', page)
        assert tag and "readonly" in tag.group(0), name
    select_tag = re.search(r'<select[^>]*name="market"[^>]*>', page)
    assert select_tag and "disabled" in select_tag.group(0)
    assert '<input type="hidden" name="market" value="india">' in page
    assert page.count("Fixed: this is an invented company") == 3
    real = (await admin.get("/admin/market-company/edit/16")).text
    assert "Fixed: this is an invented company" not in real
    assert "readonly" not in (re.search(r'<input[^>]*name="symbol"[^>]*>', real) or [""])[0]
    assert (await edit(admin, f"market-company/edit/{sample.id}")).status_code == 302


# Admin: market data


async def test_admin_refuses_real_mode_until_the_licence_is_complete(
    admin: AsyncClient, client: AsyncClient, market: AsyncSession
) -> None:
    page = (await admin.get("/admin/market-data-settings/edit/1")).text
    assert "Sample prices: invented, and labelled as invented" in page
    assert "word for word" in page and "Licence ends on" in page
    assert "Licence confirmed: not yet" in page
    response = await edit(admin, "market-data-settings/edit/1", change={"data_mode": "real"})
    assert response.status_code == 400
    assert "Real prices need every box under" in response.text
    assert (await settings_row(market)).data_mode == "sample"

    complete = {
        "data_mode": "real",
        "provider_name": "Example Data Ltd",
        "attribution": "Prices: Example Data Ltd.",
        "licence_reference": "Order 1",
        "licence_expires_on": "2099-12-31",
        "licence_us": "y",
        "licence_confirmed": "y",
    }
    for missing in (
        "provider_name", "attribution", "licence_reference", "licence_expires_on",
        "licence_us", "licence_confirmed",
    ):  # fmt: skip
        values = form_values(page) | complete
        del values[missing]
        response = await admin.post("/admin/market-data-settings/edit/1", data=values)
        assert response.status_code == 400, missing
        assert (await settings_row(market)).data_mode == "sample"

    response = await edit(admin, "market-data-settings/edit/1", change=complete)
    assert response.status_code == 302, response.text
    row = await settings_row(market)
    await market.refresh(row)
    assert row.licence_confirmed_by == "teacher"
    assert row.licence_confirmed_at is not None
    assert abs(row.licence_confirmed_at - datetime.now(UTC)) < timedelta(minutes=1)
    us = (await client.get("/api/v1/market/companies?market=us")).json()["items"]
    assert us[0]["kind"] == "real"
    india = (await client.get("/api/v1/market/companies?market=india")).json()["items"]
    assert india[0]["kind"] == "sample"  # India not ticked
    page = (await admin.get("/admin/market-data-settings/edit/1")).text
    assert "Licence confirmed: by teacher on" in page
    assert "The licence does not cover India" in page

    # Unticking clears the record; real mode is then refused.
    values = form_values(page)
    del values["licence_confirmed"]
    assert (await admin.post("/admin/market-data-settings/edit/1", data=values)).status_code == 400
    values["data_mode"] = ["sample"]
    assert (await admin.post("/admin/market-data-settings/edit/1", data=values)).status_code == 302
    await market.refresh(row)
    assert row.licence_confirmed_by is None and row.licence_confirmed_at is None


async def test_admin_says_when_the_licence_has_ended(
    admin: AsyncClient, client: AsyncClient, market: AsyncSession
) -> None:
    await set_settings(market, **(LICENCE | {"licence_expires_on": date(2026, 1, 31)}))
    page = (await admin.get("/admin/market-data-settings/edit/1")).text
    assert "India is back on invented prices: the licence ended on 31 Jan 2026" in page
    assert "The US is back on invented prices" in page
    items = (await client.get("/api/v1/market/companies")).json()["items"]
    assert {item["kind"] for item in items} == {"sample"}
    refusal = await market_fetch.fetch(market, secret=SECRET, now=NOW)
    assert refusal.startswith("The licence has ended for every market it covers.")


async def test_admin_help_says_what_the_caption_shows(
    admin: AsyncClient, market: AsyncSession
) -> None:
    page = html.unescape((await admin.get("/admin/market-data-settings/edit/1")).text)
    assert "Fetched prices are stored under this name. Not shown on its own" in page
    assert "it is shown under the chart exactly as written" in page


async def test_licence_end_is_judged_in_each_market_own_time(
    admin: AsyncClient, market: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    # 20:00 UTC on 18 Dec: the 19th in India, still the 18th in New York.
    evening = datetime(2026, 12, 18, 20, tzinfo=UTC)
    await set_settings(market, **(LICENCE | {"licence_expires_on": date(2026, 12, 18)}),
                       provider_kind="twelve_data", api_key=SEALED)  # fmt: skip
    settings = await settings_row(market)
    assert services.served_kind(settings, "india", evening) == "sample"
    assert services.served_kind(settings, "us", evening) == "real"
    notice = licence_notice(settings, evening)
    assert notice is not None and notice.startswith("India is back on invented prices")
    assert "US" not in notice
    assert market_fetch.refusal(settings, evening) is None

    await only(market, "BSE:TCS", "NASDAQ:AAPL")
    seen = mock_client(monkeypatch, twelve_data_answer)
    result = await market_fetch.fetch(market, secret=SECRET, now=evening, sleep=no_sleep)
    assert result == (
        "Twelve Data: 2 days for 1 companies. Skipped India: the licence has ended there."
    )
    assert [request.url.params["symbol"] for request in seen] == ["AAPL"]

    next_day = datetime(2026, 12, 19, 6, tzinfo=UTC)  # the 19th in New York too
    assert market_fetch.refusal(settings, next_day) is not None
    assert services.served_kind(settings, "us", next_day) == "sample"


async def test_api_key_is_write_only_in_the_admin(
    admin: AsyncClient, market: AsyncSession, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.DEBUG)
    path = "market-data-settings/edit/1"
    assert "no key saved" in (await admin.get(f"/admin/{path}")).text
    response = await edit(admin, path, change={"api_key": KEY, "provider_kind": "twelve_data"})
    assert response.status_code == 302
    page = (await admin.get(f"/admin/{path}")).text
    assert KEY not in page and "a key is saved" in page
    assert 'type="password"' in page
    stored = (await settings_row(market)).api_key
    assert stored is not None and KEY not in stored
    assert key_box.decrypt(stored, SECRET) == KEY

    assert (await edit(admin, path)).status_code == 302  # left empty: kept
    await market.refresh(await settings_row(market))
    assert (await settings_row(market)).api_key == stored
    for page_path in ("market-data-settings/list", "market-data-settings/edit/1"):
        assert KEY not in (await admin.get(f"/admin/{page_path}")).text

    assert (await edit(admin, path, change={"api_key": "REMOVE"})).status_code == 302
    await market.refresh(await settings_row(market))
    assert (await settings_row(market)).api_key is None
    assert KEY not in caplog.text


# Admin: CSV upload


async def upload(admin: AsyncClient, content: bytes, **fields: str) -> httpx.Response:
    data = {"source": "Hand file", "attribution": "Prices: hand file", "adjustment": "splits"}
    data |= fields
    return await admin.post(
        "/admin/market-company/action/upload-prices?pks=16",
        data=data,
        files={"file": ("prices.csv", content, "text/csv")},
    )


CSV = (
    b"date,open,high,low,close,volume\n2025-01-02,100,101,99,100,5\n2025-01-03,200,201,199,200,5\n"
)


async def test_admin_uploads_real_prices_and_shows_warnings(
    admin: AsyncClient, client: AsyncClient, market: AsyncSession
) -> None:
    page = (await admin.get("/admin/market-company/edit/16")).text
    assert "Upload real prices for Reliance Industries" in page
    response = await upload(admin, CSV)
    assert response.status_code == 200, response.text
    assert "Loaded 2 days for Reliance Industries" in response.text
    assert "close moved from 100 to 200" in response.text
    assert await bar_count(market, "real") == 2

    await set_settings(market, **LICENCE)
    body = (await client.get("/api/v1/market/bars?market=india&symbol=BSE:RELIANCE")).json()
    assert [bar["close"] for bar in body["bars"]] == [100.0, 200.0]
    assert body["source"] == "Hand file"


@pytest.mark.parametrize(
    ("content", "fields", "message"),
    [
        (b"date,open,high,low,close,volume\n2025-01-04,1,2,1,1,5\n", {}, "Saturday"),
        (b"date,open,high,low,close,volume\n2025-01-02,1,2,x,1,5\n", {}, "low: &#39;x&#39; is not"),
        (b"\x89PNG\r\n\x1a\n\xff\xfe", {}, "this is not a CSV file"),
        (CSV, {"attribution": " "}, "Fill in the credit line the licence asks for"),
        (b"date,open,high,low,close,volume\n", {}, "no prices"),
        (CSV, {"source": " "}, "Fill in where the prices came from"),
        (CSV, {"adjustment": "dividends"}, "Choose how the prices are adjusted"),
        (b"x" * (5 * 1024 * 1024 + 1), {}, "larger than 5 MB"),
    ],
)
async def test_admin_upload_refuses_bad_files(
    admin: AsyncClient,
    market: AsyncSession,
    content: bytes,
    fields: dict[str, str],
    message: str,
) -> None:
    response = await upload(admin, content, **fields)
    assert response.status_code == 400
    assert message in response.text
    assert await bar_count(market, "real") == 0


async def test_admin_upload_keeps_one_source_unless_replace_is_ticked(
    admin: AsyncClient, market: AsyncSession
) -> None:
    assert (await upload(admin, CSV)).status_code == 200
    refused = await upload(admin, CSV, source="Other file")
    assert refused.status_code == 400
    text_ = html.unescape(refused.text)
    assert (
        'One company keeps one source. To switch, upload again with "Replace this '
        "company's real prices\" ticked.</div>"
    ) in text_
    assert ".." not in text_ and "Correct the file" not in text_
    other = await upload(admin, CSV, adjustment="raw")
    assert "ticked." in html.unescape(other.text) and "Correct the file" not in other.text
    weekend = await upload(admin, b"date,open,high,low,close,volume\n2025-01-04,1,2,1,1,5\n")
    assert "Correct the file" in weekend.text and ".." not in weekend.text
    single = b"date,open,high,low,close,volume\n2025-01-06,1,2,1,1,5\n"
    assert (await upload(admin, single, source="Other file", replace="y")).status_code == 200
    sources = (await market.scalars(select(MarketBar.source).where(MarketBar.kind == "real"))).all()
    assert sources == ["Other file"]
    assert await bar_count(market, "sample") == 8 * 260  # sample prices untouched


async def test_admin_upload_needs_login(client: AsyncClient, market: AsyncSession) -> None:
    response = await client.post(
        "/admin/market-company/action/upload-prices?pks=16",
        headers={"Origin": "http://testserver"},
        files={"file": ("prices.csv", CSV, "text/csv")},
    )
    assert response.headers["location"].endswith("/admin/login")
    assert await bar_count(market, "real") == 0


# Fetch


def twelve_data_answer(request: httpx.Request) -> httpx.Response:
    assert request.headers["authorization"] == f"apikey {KEY}"
    assert KEY not in str(request.url)
    params = request.url.params
    assert params["interval"] == "1day" and params["adjust"] == "splits"
    values = [
        {"datetime": "2026-01-05", "open": "10", "high": "11", "low": "9.5", "close": "10.5",
         "volume": "1000"},
        {"datetime": "2026-01-06", "open": "10.5", "high": "12", "low": "10", "close": "11",
         "volume": "2000"},
    ]  # fmt: skip
    return httpx.Response(200, json={"meta": {}, "values": values, "status": "ok"})


def mock_client(
    monkeypatch: pytest.MonkeyPatch, handler: Callable[[httpx.Request], httpx.Response]
) -> list[httpx.Request]:
    seen: list[httpx.Request] = []

    def record(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return handler(request)

    monkeypatch.setattr(
        market_fetch,
        "make_client",
        lambda: httpx.AsyncClient(transport=httpx.MockTransport(record)),
    )
    return seen


async def no_sleep(seconds: float) -> None:
    pass


async def only(session: AsyncSession, *symbols: str) -> None:
    await session.execute(
        update(MarketCompany).where(MarketCompany.symbol.not_in(symbols)).values(active=False)
    )
    await session.commit()


async def test_fetch_runs_only_in_real_mode_with_a_confirmed_licence_and_key(
    market: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    seen = mock_client(monkeypatch, twelve_data_answer)
    result = await market_fetch.fetch(market, secret=SECRET, now=NOW, sleep=no_sleep)
    assert result == "Set Prices to real prices and save, then fetch."
    await set_settings(market, **LICENCE)
    assert "Set Where prices come from to Twelve Data or Massive" in await market_fetch.fetch(
        market, secret=SECRET, now=NOW
    )
    await set_settings(market, provider_kind="twelve_data")
    assert (
        await market_fetch.fetch(market, secret=SECRET, now=NOW)
        == "Paste the API key and save, then fetch."
    )
    assert seen == []
    assert (await settings_row(market)).last_fetch_at is None


def test_key_box_round_trip_and_wrong_secret() -> None:
    sealed = key_box.encrypt(KEY, SECRET)
    assert sealed != KEY and KEY not in sealed
    assert sealed != key_box.encrypt(KEY, SECRET)  # a fresh token each time
    assert key_box.decrypt(sealed, SECRET) == KEY
    assert key_box.decrypt(sealed, "another-secret-of-32-characters!") is None
    assert key_box.decrypt(KEY, SECRET) is None  # a plain key is not a token


async def test_fetch_with_a_key_saved_under_another_secret_says_so(
    market: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    old = key_box.encrypt(KEY, "the-secret-before-it-was-changed")
    await set_settings(market, **LICENCE, provider_kind="twelve_data", api_key=old)
    seen = mock_client(monkeypatch, twelve_data_answer)
    result = await market_fetch.fetch(market, secret=SECRET, now=NOW, sleep=no_sleep)
    assert result == "The saved API key can't be read; enter it again."
    assert (await settings_row(market)).last_fetch_result == result
    assert seen == []


async def test_twelve_data_fetch_maps_symbols_and_saves_the_result(
    market: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    await set_settings(market, **LICENCE, provider_kind="twelve_data", api_key=SEALED)
    await only(market, "BSE:RELIANCE", "NASDAQ:AAPL", "BSE:BAJFINANCE")
    seen = mock_client(monkeypatch, twelve_data_answer)
    pauses: list[float] = []

    async def sleep(seconds: float) -> None:
        pauses.append(seconds)

    result = await market_fetch.fetch(market, secret=SECRET, now=NOW, sleep=sleep)
    assert result == "Twelve Data: 6 days for 3 companies."
    assert pauses == [8.0, 8.0]
    params = {request.url.params.get("isin") or request.url.params["symbol"]: request.url.params
              for request in seen}  # fmt: skip
    assert params["INE002A01018"]["mic_code"] == "XBOM"  # Reliance through its ISIN
    assert params["INE296A01032"]["mic_code"] == "XBOM"  # Bajaj Finance, to confirm
    assert params["AAPL"]["mic_code"] == "XNAS"
    assert params["AAPL"]["start_date"] == "2023-12-15"
    assert params["AAPL"]["end_date"] == "2026-12-17"
    row = await settings_row(market)
    assert row.last_fetch_at == NOW and row.last_fetch_result == result
    sources = set(await market.scalars(select(MarketBar.source).where(MarketBar.kind == "real")))
    assert sources == {"Example Data Ltd"}

    # The next fetch asks only for the days after the last one stored.
    seen.clear()
    await market_fetch.fetch(market, secret=SECRET, now=NOW, sleep=no_sleep)
    assert {request.url.params["start_date"] for request in seen} == {"2026-01-07"}


@pytest.mark.parametrize(
    ("answer", "expected"),
    [
        (httpx.Response(429), "request limit was reached"),
        (httpx.Response(200, json={"code": 429, "message": "x", "status": "error"}), "limit"),
        (
            httpx.Response(200, json={"code": 401, "message": "x", "status": "error"}),
            "did not accept the API key",
        ),
        (httpx.Response(401), "did not accept the API key"),
        (httpx.Response(500), "The provider sent back an error (500). Try again in an hour"),
        (
            httpx.Response(
                200, json={"code": 400, "message": "**symbol** not found: BSE", "status": "error"}
            ),
            "The provider says: **symbol** not found: BSE.",
        ),
        (httpx.Response(200, text="<html>"), "not readable"),
        (
            httpx.Response(
                200,
                json={
                    "values": [
                        {
                            "datetime": "2026-01-05",
                            "open": "x",
                            "high": "1",
                            "low": "1",
                            "close": "1",
                        }
                    ],
                    "status": "ok",
                },
            ),
            "as a price",
        ),
    ],  # fmt: skip
)
async def test_fetch_problems_are_saved_in_plain_words(
    market: AsyncSession, monkeypatch: pytest.MonkeyPatch, answer: httpx.Response, expected: str
) -> None:
    await set_settings(market, **LICENCE, provider_kind="twelve_data", api_key=SEALED)
    await only(market, "NASDAQ:AAPL", "NASDAQ:MSFT")
    seen = mock_client(monkeypatch, lambda request: answer)
    result = await market_fetch.fetch(market, secret=SECRET, now=NOW, sleep=no_sleep)
    assert "Problems: Apple: " in result and expected in result
    assert KEY not in result
    assert (await settings_row(market)).last_fetch_result == result
    if "limit" in expected:
        assert len(seen) == 1  # stops at the limit instead of trying every company
    assert await bar_count(market, "real") == 0


@pytest.mark.parametrize(
    "answer",
    [
        httpx.Response(404),
        httpx.Response(200, json={"code": 404, "message": "not found", "status": "error"}),
    ],
)
async def test_twelve_data_404_means_no_data(
    market: AsyncSession, monkeypatch: pytest.MonkeyPatch, answer: httpx.Response
) -> None:
    await set_settings(market, **LICENCE, provider_kind="twelve_data", api_key=SEALED)
    await only(market, "NASDAQ:AAPL")
    mock_client(monkeypatch, lambda request: answer)
    result = await market_fetch.fetch(market, secret=SECRET, now=NOW, sleep=no_sleep)
    assert result == "Twelve Data: 0 days for 1 companies."


async def test_fetch_asks_only_for_licensed_markets_and_real_companies(
    market: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    await set_settings(
        market, **(LICENCE | {"licence_india": False}), provider_kind="twelve_data",
        api_key=SEALED,
    )  # fmt: skip
    await only(market, "NASDAQ:AAPL", "BSE:TCS", "SAMPLE:A")
    seen = mock_client(monkeypatch, twelve_data_answer)
    result = await market_fetch.fetch(market, secret=SECRET, now=NOW, sleep=no_sleep)
    assert result == "Twelve Data: 2 days for 1 companies."
    assert [request.url.params["symbol"] for request in seen] == ["AAPL"]
    stored = await market.scalar(
        select(MarketBar.attribution).where(MarketBar.kind == "real").limit(1)
    )
    assert stored == "Prices: Example Data Ltd."


async def test_network_errors_name_no_technical_class_except_in_the_log(
    market: AsyncSession, monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    await set_settings(market, **LICENCE, provider_kind="twelve_data", api_key=SEALED)
    await only(market, "NASDAQ:AAPL")

    def down(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("refused", request=request)

    mock_client(monkeypatch, down)
    result = await market_fetch.fetch(market, secret=SECRET, now=NOW, sleep=no_sleep)
    assert result.endswith(
        "Apple: Could not reach the provider. Check the internet connection of the server, "
        "then use Fetch now again."
    )
    assert "ConnectError" not in result
    assert "ConnectError" in caplog.text and KEY not in caplog.text


async def test_fetch_result_explains_warnings_and_an_empty_list(
    market: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    await set_settings(market, **LICENCE, provider_kind="twelve_data", api_key=SEALED)
    await only(market, "NASDAQ:AAPL")

    def jump(request: httpx.Request) -> httpx.Response:
        values = [
            {"datetime": "2026-01-05", "open": "10", "high": "10", "low": "10", "close": "10"},
            {"datetime": "2026-01-06", "open": "20", "high": "20", "low": "20", "close": "20"},
        ]
        return httpx.Response(200, json={"values": values, "status": "ok"})

    mock_client(monkeypatch, jump)
    result = await market_fetch.fetch(market, secret=SECRET, now=NOW, sleep=no_sleep)
    assert result == (
        "Twelve Data: 2 days for 1 companies. 1 days to check: the price moved more than 40 % "
        "in a day (often a split), or has more decimals than usual. They are shown on the "
        "chart; check them against the company's announcements."
    )
    await only(market)
    result = await market_fetch.fetch(market, secret=SECRET, now=NOW, sleep=no_sleep)
    assert result == 'Nothing was fetched: no company is ticked "Show in the company list".'


async def test_fetch_timeout_is_a_plain_error(
    market: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    await set_settings(market, **LICENCE, provider_kind="massive", api_key=SEALED)
    await only(market, "NASDAQ:AAPL")

    def slow(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("slow", request=request)

    mock_client(monkeypatch, slow)
    result = await market_fetch.fetch(market, secret=SECRET, now=NOW, sleep=no_sleep)
    assert result == (
        "Massive: 0 days for 1 companies. Problems: Apple: The provider did not answer "
        "in time. Try Fetch now again later."
    )


async def test_massive_fetch_follows_pages_and_skips_india(
    market: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    await set_settings(market, **LICENCE, provider_kind="massive", api_key=SEALED)
    await only(market, "NASDAQ:AAPL", "BSE:TCS")
    # 5 Jan 2026 00:00 in New York is 05:00 UTC.
    start = int(datetime(2026, 1, 5, 5, tzinfo=UTC).timestamp() * 1000)
    day = 86_400_000

    def answer(request: httpx.Request) -> httpx.Response:
        assert request.headers["authorization"] == f"Bearer {KEY}"
        assert KEY not in str(request.url)
        if "cursor" in str(request.url):
            results = [{"t": start + day, "o": 1.6, "h": 2, "l": 1.5, "c": 1.8, "v": 20.0}]
            return httpx.Response(200, json={"status": "OK", "results": results})
        assert request.url.path == "/v2/aggs/ticker/AAPL/range/1/day/2023-12-15/2026-12-17"
        assert request.url.params["adjusted"] == "true"
        results = [{"t": start, "o": 1, "h": 2, "l": 0.5, "c": 1.5, "v": 10}]
        next_url = "https://api.massive.com/v2/aggs/next?cursor=abc"
        return httpx.Response(200, json={"status": "OK", "results": results, "next_url": next_url})

    mock_client(monkeypatch, answer)
    result = await market_fetch.fetch(market, secret=SECRET, now=NOW, sleep=no_sleep)
    assert result == (
        "Massive: 2 days for 2 companies. Problems: Tata Consultancy Services: "
        "Massive has US prices only."
    )
    days = (
        await market.scalars(
            select(MarketBar.date).where(MarketBar.kind == "real").order_by(MarketBar.date)
        )
    ).all()
    assert days == [date(2026, 1, 5), date(2026, 1, 6)]


async def test_fetch_now_button_runs_the_fetch_in_the_background(
    app: FastAPI, admin: AsyncClient, market: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    page = (await admin.get("/admin/market-data-settings/edit/1")).text
    assert "Set Prices to real prices and save, then fetch." in page
    refused = await admin.post("/admin/market-data-settings/action/fetch-now")
    assert "Nothing was fetched" in refused.text

    await set_settings(market, **LICENCE, provider_kind="twelve_data", api_key=SEALED)
    await only(market, "NASDAQ:AAPL")
    mock_client(monkeypatch, twelve_data_answer)
    assert "Fetch now" in (await admin.get("/admin/market-data-settings/edit/1")).text
    started = await admin.post("/admin/market-data-settings/action/fetch-now")
    assert "Fetching has started" in started.text
    await FETCHES["running"]
    page = (await admin.get("/admin/market-data-settings/edit/1")).text
    assert "Twelve Data: 2 days for 1 companies." in page


async def test_fetch_command(
    market: AsyncSession, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    class Url:
        def get_secret_value(self) -> str:
            return DATABASE_URL

    class Settings:
        database_url = Url()
        secret_key = SecretStr(SECRET)

    monkeypatch.setattr(market_fetch, "get_settings", lambda: Settings())
    monkeypatch.setattr(asyncio, "sleep", no_sleep)
    await set_settings(market, **LICENCE, provider_kind="twelve_data", api_key=SEALED)
    mock_client(monkeypatch, twelve_data_answer)
    code = await asyncio.to_thread(market_fetch.main, ["--market", "us", "--symbol", "NASDAQ:AAPL"])
    assert code == 0
    assert "Twelve Data: 2 days for 1 companies." in capsys.readouterr().out


# Migration


def test_migration_0010_drops_sample_bars_of_real_companies_and_goes_back() -> None:
    url = make_url(DATABASE_URL).set(database="edufex_sample_companies_migration_test")
    address = url.render_as_string(hide_password=False)
    config = alembic_config(address)

    async def sql(query: str) -> Any:
        engine = create_async_engine(address)
        async with engine.begin() as connection:
            result = await connection.execute(text(query))
            rows = result.all() if result.returns_rows else None
        await engine.dispose()
        return rows

    bar = (
        "INSERT INTO market_bars (market, symbol, date, open, high, low, close, volume, "
        "source, kind) VALUES ('india', 'BSE:TCS', '2025-01-02', 1, 1, 1, 1, 1, 's', '{}')"
    )
    asyncio.run(recreate_database(address))
    command.upgrade(config, "0009")
    asyncio.run(sql(bar.format("sample")))
    asyncio.run(sql(bar.format("real")))
    asyncio.run(sql(
        "INSERT INTO market_data_settings (data_mode, provider_name, attribution, "
        "licence_reference, licence_confirmed) VALUES ('real', 'P', 'A', 'R', true)"
    ))  # fmt: skip
    command.upgrade(config, "head")
    assert asyncio.run(sql("SELECT kind FROM market_bars")) == [("real",)]
    assert asyncio.run(sql("SELECT data_mode, licence_confirmed FROM market_data_settings")) == [
        ("sample", False)
    ]
    asyncio.run(sql(
        "INSERT INTO market_companies (market, symbol, name, exchange_label, is_sample) "
        "VALUES ('us', 'SAMPLE:A', 'Sample company A', 'Sample', true)"
    ))  # fmt: skip
    command.downgrade(config, "0009")
    assert asyncio.run(sql("SELECT count(*) FROM market_companies")) == [(0,)]
    command.upgrade(config, "head")


def test_migration_0009_encrypts_a_plain_key_and_goes_back(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    url = make_url(DATABASE_URL).set(database="edufex_key_migration_test")
    address = url.render_as_string(hide_password=False)
    config = alembic_config(address)
    monkeypatch.setenv("SECRET_KEY", SECRET)

    async def sql(query: str) -> Any:
        engine = create_async_engine(address)
        async with engine.begin() as connection:
            result = await connection.execute(text(query))
            rows = result.all() if result.returns_rows else None
        await engine.dispose()
        return rows

    asyncio.run(recreate_database(address))
    command.upgrade(config, "0008")
    asyncio.run(sql(f"INSERT INTO market_data_settings (api_key) VALUES ('{KEY}')"))
    command.upgrade(config, "head")
    [(stored,)] = asyncio.run(sql("SELECT api_key FROM market_data_settings"))
    assert stored != KEY and key_box.decrypt(stored, SECRET) == KEY
    command.upgrade(config, "head")  # nothing left to do
    command.downgrade(config, "0008")
    assert asyncio.run(sql("SELECT api_key FROM market_data_settings")) == [(KEY,)]
    command.upgrade(config, "head")
    monkeypatch.setenv("SECRET_KEY", "another-secret-of-32-characters!")
    command.downgrade(config, "0008")  # unreadable under the new secret: dropped
    assert asyncio.run(sql("SELECT api_key FROM market_data_settings")) == [(None,)]


def test_migration_0008_goes_down_with_sample_bars_and_up_again() -> None:
    url = make_url(DATABASE_URL).set(database="edufex_market_data_migration_test")
    address = url.render_as_string(hide_password=False)
    config = alembic_config(address)

    async def sql(query: str) -> Any:
        engine = create_async_engine(address)
        async with engine.begin() as connection:
            result = await connection.execute(text(query))
            rows = result.all() if result.returns_rows else None
        await engine.dispose()
        return rows

    bar = (
        "INSERT INTO market_bars (market, symbol, date, open, high, low, close, volume, "
        "source, kind) VALUES ('us', 'NYSE:KO', '2025-01-02', 1, 1, 1, 1, 1, 's', '{}')"
    )
    asyncio.run(recreate_database(address))
    command.upgrade(config, "head")
    asyncio.run(sql(bar.format("sample")))
    asyncio.run(sql(bar.format("real")))  # same day, other kind: allowed
    command.downgrade(config, "0007")
    assert asyncio.run(sql("SELECT count(*) FROM market_bars")) == [(1,)]
    command.upgrade(config, "head")
    assert asyncio.run(sql("SELECT kind FROM market_bars")) == [("real",)]
    assert json.dumps(asyncio.run(sql("SELECT data_mode FROM market_data_settings"))) == "[]"
