# Market chart module

The chart on Home, under the headline. The visitor picks India or US and a company, and sees a daily candle chart. Brief sections 12 and 14.

## Three sources, one setting

The source is set in the admin, under **Profile, photo, announcement, chart → Market chart on Home**. Saving refreshes the website straight away. No rebuild is needed.

| Setting (`market_chart_source`) | What Home shows | Sends anything to a third party? | Open questions before production |
|---|---|---|---|
| `off`, "Practice chart only" (default) | The invented practice chart | No | None |
| `tradingview`, "TradingView, recent prices" | TradingView's free Advanced Chart widget, with end-of-day prices for India and prices delayed about 15 minutes for the US | Yes, the visitor's browser loads TradingView's frame | The lawyer on SEBI's 30-day rule. TradingView's written OK for a site that sells courses |
| `own`, "Our own chart, prices at least 31 days old" | Our chart, drawn with TradingView Lightweight Charts (Apache 2.0) from prices in our database | No. Prices come from our own API | A data licence that allows public display. See [data-sources.md](data-sources.md) |

Production stays `off` until the owner clears the open questions. Client presentations use `tradingview`, or `own` with sample data.

## How the own chart gets its prices

```
data source → importer → market_bars table → GET /api/v1/market/bars → OwnChart (browser)
```

- **The 31-day rule.** The API never returns a bar newer than today minus 31 days. Today is counted in `Asia/Kolkata` for India and `America/New_York` for the US. The rule lives in `latest_bar_date()` in `apps/api/app/services.py`, and it applies whatever the table holds.
- **The endpoint.** `GET /api/v1/market/bars?market=india|us&symbol=BSE:RELIANCE` returns daily bars, oldest first, up to 500, along with the currency, the source and the last date. A symbol that isn't listed returns 404. A listed symbol with no prices returns `bars: []`, and Home then shows the practice chart with "No prices loaded yet". The full contract is in [docs/api.md](../../api.md).
- **The importer.** It is a set of source adapters, `apps/api/app/market_import.py`. The only adapter today reads a CSV file. It fetches nothing from the internet.

  ```
  # inside the api container (uv has no cache folder there, so use python directly)
  docker compose exec api python -m app.market_import csv /path/in/container.csv \
    --market india --symbol BSE:TCS --source "BSE bhavcopy"
  # on the host, in apps/api
  uv run python -m app.market_import csv FILE --market india --symbol BSE:TCS --source "..."
  ```

  The CSV header is `date,open,high,low,close,volume`, with dates as `YYYY-MM-DD`. The importer checks the symbol, header, dates, numbers and repeated dates, and refuses files over 20 MB. Loading a day again replaces it. The database also refuses impossible bars: high and low must contain open and close, and volume can't be negative.
- **A real source.** Write one adapter per provider in `market_import.py`, after the owner has chosen a provider and has a licence. Run it by hand or monthly. Shown prices are always at least 31 days old, so a monthly run is enough.

## Files

| Part | Files |
|---|---|
| Setting | `apps/api/app/models.py` (profile `market_chart_source`), migration `0005`, admin `apps/api/app/admin/views.py` |
| Prices | migration `0006` (`market_bars`), `schemas.py`, `routers`, `services.py` (`latest_bar_date`), `repositories`, `market_import.py`, `market_symbols.py` |
| Website | `apps/web/components/market-desk.tsx` (picker, Move/Done, fallback, focus), `market-chart.tsx` (provider interface, `chart(source, props)`), `tradingview-chart.tsx`, `own-chart.tsx`, `company-picker.tsx`, `apps/web/lib/companies.ts` |
| Tests | `apps/api/tests/test_market.py`, `apps/web/tests/market-desk.test.tsx`, `e2e/tests/market-chart.spec.ts` (all three sources) |

## How to…

- **Add a company:** add it to `apps/web/lib/companies.ts` and `apps/api/app/market_symbols.py`. A test fails if the two lists drift apart. Then import its prices if `own` is in use.
- **Add a provider (another chart):** write a component with the props in `market-chart.tsx` and add it to `chart()`. Add a choice to the setting through a migration and the contract. The picker, Move/Done, fallback and focus handling in `market-desk.tsx` stay as they are.
- **Switch for a presentation:** open the admin, choose the source and save. Switch back to `off` afterwards if this is the production database.

## Rules the module keeps

- Our candles are hollow (up) or filled (down) in the ground and ink colours, never red and green. TradingView's widget keeps its own colours.
- Lightweight Charts loads only in `own` mode, as a separate chunk of about 62 KB gzipped, so `off` and `tradingview` don't download it. Its licence notice is in `own-chart.tsx`, and the caption links to tradingview.com.
- In `own` mode the caption reads "End-of-day prices to <date>, at least 31 days old. An example, not a recommendation. Source: <source>."
- No buy or sell signals, no levels to trade, no talk about future prices.
- The security policy always allows TradingView's frame, because the policy is built at build time and the setting changes without a rebuild. Nothing creates a frame in `off` or `own` mode.

## Open

- A data licence for `own` in production: see [data-sources.md](data-sources.md). The owner chooses the provider.
- The own chart has no volume bars yet, while the practice chart does.
- On phones the own caption runs to 5 lines. A shorter phone caption is for ui-ux-engineer and the strategist.
