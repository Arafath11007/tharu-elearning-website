# Market chart module

The chart on Home, under the headline. The visitor picks India or US and a company, and sees a daily candle chart. Brief sections 12 and 14.

## Three sources, one setting

The source is set in the admin, under **Profile, photo, announcement, chart → Market chart on Home**. Saving refreshes the website straight away. No rebuild is needed.

| Setting (`market_chart_source`) | What Home shows | Sends anything to a third party? | Open questions before production |
|---|---|---|---|
| `off`, "Practice chart only" (default) | The invented practice chart | No | None |
| `tradingview`, "TradingView, recent prices" | TradingView's free Advanced Chart widget, with end-of-day prices for India and prices delayed about 15 minutes for the US | Yes, the visitor's browser loads TradingView's frame | The lawyer on SEBI's 30-day rule. TradingView's written OK for a site that sells courses |
| `own`, "Our own chart, prices at least 35 days old" | Our chart, drawn with TradingView Lightweight Charts (Apache 2.0) from prices in our database | No. Prices come from our own API | A data licence that allows public display. See [data-sources.md](data-sources.md) |

Production stays `off` until the owner clears the open questions. Client presentations use `tradingview`, or `own` with sample data.

## How the own chart gets its prices

```
seed (sample) ─┐
CSV upload  ───┼→ market_bars (kind sample or real) → GET /api/v1/market/bars → OwnChart (browser)
importer    ───┤                ↑ "Market data" chooses which kind is served
fetch       ───┘
```

- **The 35-day rule.** The API never returns a bar newer than today minus 35 days: SEBI's 30 days plus a margin of five, so a stricter reading is covered. Today is counted in `Asia/Kolkata` for India and `America/New_York` for the US. The rule is the constant `BAR_AGE` in `apps/api/app/services.py`, used by `latest_bar_date()`, and it applies whatever the table holds.
- **The companies.** `GET /api/v1/market/companies` lists the active companies of the admin's "Chart companies". There are two kinds. Real companies are listed ones, each with an ISIN, the stable key a provider adapter maps through (Bajaj Finance's is still to confirm and Kotak Mahindra Bank's is empty: `docs/content-to-verify.md`). Sample companies are invented, "Sample company A" to "D" in each market, with a reserved `SAMPLE:` symbol, round base prices and no ISIN; only they have sample prices, so invented prices never carry a real company's name. Without `kind`, the endpoint lists for each market the kind our own chart serves there; the TradingView chart asks with `kind=real`.
- **The endpoint.** `GET /api/v1/market/bars?market=india|us&symbol=BSE:RELIANCE` returns daily bars, oldest first, up to 500, with the currency, the kind, the source, the provider name and credit line (real only), the adjustment and the last date. A symbol that isn't an active company returns 404. A company without bars of the current kind returns `bars: []`. The full contract is in [docs/api.md](../../api.md).
- **Sample or real, per market.** A market is served real prices only when "Market data" says Prices = real, the licence is confirmed, its end date is today or later, and the licence is ticked as covering that market. Otherwise that market shows the sample companies and their invented prices, with the source "Sample data". So an expired licence goes back to sample by itself, and the admin says why. In real mode the caption shows the provider name and the credit line of the bars served (each CSV upload and each fetch stores its own) exactly as typed. The admin refuses real until the provider name, credit line, licence reference, end date and at least one market are filled in and the licence is ticked; ticking records the admin login and the time.
- **The rules every load follows** (`load()` in `apps/api/app/market_import.py`, used by the command line, the admin upload and the fetch): the company must be in the list; no Saturday, Sunday or future dates; high and low contain open and close; one source and one adjustment per company (`splits` by default: adjusted for splits and bonus issues, not dividends; `raw`: as traded, as in exchange files); "replace" deletes the company's real bars first, to change either. Warnings, which still load: a close more than 40 % from the day before (usually a split not adjusted), more than 2 decimals in INR or 4 in USD, and days newer than the 35-day limit (stored, shown once old enough).

## Admin steps

### Sample prices (the default)

1. "Market chart" → "Market data": Prices = "Sample prices". Save.
2. Profile page → "What the chart on Home shows" = "Our own chart". Save.
3. Home lists the invented sample companies, with invented prices labelled as invented.

### Real prices

1. Get a data licence that allows public display (see [data-sources.md](data-sources.md)).
2. "Market data": fill in Data provider (shown under the chart), Credit line (copied word for word from the licence), Licence reference, Licence ends on, tick the markets the licence covers (India, US), and tick "The licence allows showing these prices on this public website". Choose where prices come from. Set Prices = "Real prices". Save. The page refuses real prices while anything is missing, and then shows who confirmed the licence and when.
3. A market that is not ticked keeps the sample companies. After the end date, the whole chart goes back to sample; after renewing, enter the new date.
4. Load prices, in either way below. Until a company has real prices, its chart shows "No prices loaded yet".

### Companies

"Market chart" → "Chart companies": add, edit, reorder (Position) or hide (untick "Show in the company list"). The list's Kind column says which are "Invented (sample prices)"; their symbol and ISIN cannot be changed, and `SAMPLE:` cannot be used for a real company. The symbol is `EXCHANGE:TICKER` in capitals as TradingView writes it (`BSE`, `NSE`, `NASDAQ` or `NYSE`), with `&` written `_`. The ISIN is checked, including its check digit. Companies are never deleted, so their prices stay. Saving refreshes the website.

## Getting real prices in

### 1. CSV upload in the admin

On a company's page under "Chart companies", "Upload real prices": a CSV of up to 5 MB with the header `date,open,high,low,close,volume`, dates as `YYYY-MM-DD`. Fill in where the prices came from, the credit line that file's licence asks for, and the adjustment, and tick "Replace" to change the source or the adjustment. Sample companies have no upload. The page shows the number of days loaded and every warning. Any error loads nothing.

The same from the command line, for larger files (20 MB):

```
# inside the api container (uv has no cache folder there, so use python directly)
docker compose exec api python -m app.market_import csv /path/in/container.csv \
  --market india --symbol BSE:TCS --source "BSE bhavcopy" \
  --attribution "Source: BSE Ltd." --adjustment splits [--replace]
# on the host, in apps/api
uv run python -m app.market_import csv FILE --market india --symbol BSE:TCS --source "..." --attribution "..."
```

### 2. A provider's API

In "Market data", choose Twelve Data or Massive, paste the API key and save. The key is stored encrypted with a key derived from `SECRET_KEY`; if `SECRET_KEY` changes, the fetch says "The saved API key can't be read; enter it again". It is write-only: it is never shown again, not returned by any API and not logged; leave the box empty to keep it, type `REMOVE` to delete it. Then press "Fetch now", or run the command. A fetch runs only in real mode with the licence ticked and a key saved. It asks for each active company's days after its last stored real bar (three years the first time), stores them as real prices with the provider name as the source, and saves the date and the result, shown on the page. A problem with one company is listed and the rest go on; reaching the provider's request limit stops the run. Requests time out after 20 seconds.

```
docker compose exec api python -m app.market_fetch                     # every active company
docker compose exec api python -m app.market_fetch --market us --symbol NASDAQ:AAPL
```

- **Twelve Data** (`app/market_fetch.py`, `TwelveData`): `GET https://api.twelvedata.com/time_series`, `interval=1day`, `adjust=splits`, `order=asc`, key in the header `Authorization: apikey …`. India goes through the ISIN with `mic_code=XBOM` (the ticker when the ISIN is empty); the US through the ticker with `mic_code` `XNAS` or `XNYS`. One request per company, 8 seconds apart (the free plan's 8 a minute). A 404 means no data for those days; a 400 shows the provider's own message (for example an unknown symbol). Public display needs the Redistribution add-on (data-sources.md).
- **Massive** (formerly Polygon; `Massive`): `GET https://api.massive.com/v2/aggs/ticker/{TICKER}/range/1/day/{from}/{to}`, `adjusted=true` (splits), `sort=asc`, following `next_url`, key in the header `Authorization: Bearer …`. US companies only; Indian ones are reported as a problem. 12 seconds apart (the free plan's 5 a minute). Confirm the header login on the account: the docs page checked on 18 December 2026 did not show it.

Tests use mocked HTTP only (`tests/test_market_data.py`); nothing calls a provider.

### Monthly cron

Shown prices are at least 35 days old, so once a month is enough. On the server, as the user that runs Docker:

```
# m h dom mon dow   (06:00 on the 2nd of each month)
0 6 2 * * cd /srv/edufex && docker compose exec -T api python -m app.market_fetch >> /var/log/edufex-market-fetch.log 2>&1
```

The command exits with 1 when the fetch was refused or had problems, so cron's mail or a monitor can report it. The log holds only counts and company names, never the key.

## Operations

- **Proxy logs.** The API logs only the method, path and status of `/api/v1/market/bars`, never the query string or the visitor's address. A production reverse proxy or CDN in front of it must do the same for this path: log the path only, without the query string (the chosen company), or do not log the request. Otherwise the Privacy page's "We do not receive or keep a record of the company you choose" is not true.

## Files

| Part | Files |
|---|---|
| Setting | `apps/api/app/models.py` (profile `market_chart_source`), migration `0005`, admin `apps/api/app/admin/views.py` (`ProfileAdmin`) |
| Companies | Admin "Market chart" → "Chart companies" (`MarketCompanyAdmin` in `apps/api/app/admin/views.py`), table `market_companies` (migration `0008`), `GET /api/v1/market/companies`, first list from `apps/api/app/seed/companies.json` |
| Market data | Admin "Market chart" → "Market data" (`MarketDataAdmin`), table `market_data_settings` (migration `0008`), API key encrypted by `apps/api/app/key_box.py` (migration `0009`) |
| Prices | migrations `0006` (`market_bars`), `0007` (`adjustment`), `0008` (`kind`) and `0010` (sample companies, licence end date and markets, attribution per bar), `schemas.py`, `routers.py`, `services.py` (`BAR_AGE`, `latest_bar_date`), `repositories.py`, `market_import.py` (CSV and the shared `load()` rules), `market_fetch.py` (Twelve Data, Massive), `seed/market.py` (sample prices), the CSV upload on each company's admin page |
| Website | `apps/web/components/market-desk.tsx` (picker, Move/Done, fallback, focus), `market-chart.tsx` (provider interface, `chart(source, props)`), `tradingview-chart.tsx`, `own-chart.tsx`, `company-picker.tsx`; the companies come from `/api/v1/market/companies` |
| Tests | `apps/api/tests/test_market.py`, `apps/api/tests/test_market_data.py`, `apps/web/tests/market-desk.test.tsx`, `e2e/tests/market-chart.spec.ts` (all three sources) |

## How to…

- **Add a company:** in the admin, "Market chart" → "Chart companies" → "New". Not in code: `apps/web/lib/companies.ts` is no longer the list. Fill in the name, market, symbol (`EXCHANGE:TICKER` as TradingView writes it, for example `NSE:HDFCLIFE`, with `&` written `_`), the exchange name to show and the ISIN, then save; the website refreshes. Check that the TradingView chart opens the symbol. A real company never gets sample prices; load real ones by CSV upload on its page or by "Fetch now". To remove a company, untick "Show in the company list"; companies are never deleted, so their prices stay.
- **Add a provider (another chart):** write a component with the props in `market-chart.tsx` and add it to `chart()`. Add a choice to the setting through a migration and the contract. The picker, Move/Done, fallback and focus handling in `market-desk.tsx` stay as they are.
- **Switch for a presentation:** open the admin, choose the source and save. Switch back to `off` afterwards if this is the production database.

## Rules the module keeps

- Our candles are hollow (up) or filled (down) in the ground and ink colours, never red and green. TradingView's widget keeps its own colours.
- Lightweight Charts loads only in `own` mode, as a separate chunk of about 62 KB gzipped, so `off` and `tradingview` don't download it. Its licence notice is in `own-chart.tsx`, and the caption links to tradingview.com.
- In `own` mode the caption reads "Daily prices to <date>, at least 35 days old, adjusted for splits. An example, not a recommendation. Source: <source>."
- No buy or sell signals, no levels to trade, no talk about future prices.
- The security policy always allows TradingView's frame, because the policy is built at build time and the setting changes without a rebuild. Nothing creates a frame in `off` or `own` mode.

## Open

- A data licence for `own` in production: see [data-sources.md](data-sources.md). The owner chooses the provider.
- The own chart has no volume bars yet, while the practice chart does.
- On phones the own caption runs to 5 lines. A shorter phone caption is for ui-ux-engineer and the strategist.
