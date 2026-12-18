# Market chart: market-correctness review

Reviewer: `trading-expert`. Branch `market-chart-module`, commit `ad493bb`, 18 December 2026. Not legal advice. Licensing is in [data-sources.md](data-sources.md).

Severity: **blocker** (fix before `own` shows real prices), **should fix**, **note**.

## 1. 31-day cutoff and time zones — note (correct)

- Checked: `latest_bar_date()` in `apps/api/app/services.py`, `repositories.market_bars` (`date <= until`).
- Found: calendar days, not trading days: today in the market's zone minus 31 days, inclusive. On 18 Dec 2026 India shows bars up to 17 Nov 2026. SEBI's "preceding thirty days" for 18 Dec is 18 Nov to 17 Dec, so 17 Nov is outside it, with no extra margin. Holidays and weekends only make the last shown bar older, never newer. Late data does not matter: the rule filters by bar date, whatever arrives when.
- The US uses `America/New_York`. That date is never later than the Indian date, so a visitor in India never sees a bar inside their own 30 days. Correct.
- Recommendation: keep calendar days. Consider a margin of a few days (for example 35) so a lawyer's stricter reading ("thirty days" counted from the bar's publication, or inclusive of today) is covered without a code change. Simpler and safer; record in `docs/decisions.md` if adopted. Any website caching of the response only makes data older, which is safe.

## 2. Bar validation — should fix

- Checked: `check_bar`, `CsvSource.bars` in `apps/api/app/market_import.py`.
- Found: checks prices above 0, high/low contain open/close, volume not negative, unique dates. Missing:
  - a date in the future or newer than the cutoff (harmless for display, the API filters, but signals a wrong file);
  - Saturday/Sunday dates and exchange holidays (NSE/BSE holiday list, NYSE holiday calendar), a sign of a wrong file or time-zone shift;
  - large jumps between consecutive closes (for example more than 40 %), the usual sign of an unadjusted split or bonus in raw exchange files;
  - prices with more than 2 decimals for INR or 4 for USD.
- Recommendation: reject weekend dates; warn (not reject) on holiday dates and on jumps, printing the dates so a person checks them against corporate actions.

## 3. Split and dividend adjustment — blocker for real data

- Found: the table stores one `source` string and no flag saying whether prices are raw or adjusted. Re-importing part of a series from another source can mix raw and adjusted bars; the chart then shows a false crash or jump at the joint.
- Exchange bhavcopy (NSE, BSE) is **raw**. A raw chart shows a 50 % "fall" on a 1:1 bonus or 2:1 split (for example Reliance's 1:1 bonus in Oct 2024). Shown to students on a teaching site, that misleads.
- Recommendation: the importer should expect **split- and bonus-adjusted OHLC, not dividend-adjusted** (dividend adjustment rewrites old prices every quarter and is less recognisable to learners), with volume adjusted by the same factor. Add `adjusted` (`raw` / `splits`) per bar or per symbol and refuse an import whose mode differs from the stored bars. For exchange files, apply the corporate action file before import. A full re-import of the symbol after each corporate action is simplest, because adjustment changes past bars.

## 4. Volume comparability — should fix (before volume bars ship)

- BSE volume is BSE only; the same stock trades several times more on NSE. Indian BSE volume is therefore not comparable with US volume (consolidated across US venues in most vendor feeds, or primary-exchange only in some). Don't compare volumes across markets or across sources in the chart or the caption.
- Recommendation: if volume bars are added, label them "BSE volume" or "Consolidated volume" from a per-source field, and adjust for splits as above.

## 5. Symbol formats — should fix

- Found: India uses TradingView's `BSE:` tickers (with `M_M` for M&M); US uses `NASDAQ:` / `NYSE:`. Exchanges match current listings (Walmart moved to Nasdaq in Dec 2025, so `NASDAQ:WMT` is right; GOOGL is class A).
- BSE bhavcopy identifies stocks by **scrip code** (Reliance 500325) and ISIN, not these tickers; NSE uses its own symbol (`M&M`) plus series (`EQ`). Tickers change (renames, demergers, for example Tata Motors' 2025 demerger); ISIN is the stable key.
- Recommendation: store an ISIN per company in `market_symbols.py` and map source codes through it in each adapter. Keep the TradingView ticker as the display key. If the owner later switches India to an NSE licence, the `BSE:` prefix and the "India, BSE" label must change with it.

## 6. Currency — note (correct)

- `CURRENCIES` gives INR for India, USD for the US, per market. Correct for these lists (no ADRs or foreign listings). Show the currency on the price axis or tooltip. Prices come as `Decimal`; good.

## 7. Own-mode caption — should fix (small)

Caption: "End-of-day prices to <date>, at least 31 days old. An example, not a recommendation. Source: <source>."

- Data licence: providers usually require their own attribution wording; `<source>` must carry the exact text from the licence (see Massive 6.1(g)). Unknown until a licence exists.
- SEBI: stating the age supports the 30-day reading; whether naming a real security at all is fine is still for the lawyer (brief section 12).
- Our rules: no call, profit or future-price wording. Passes.
- Fixes: (a) if prices are adjusted, say so: "End-of-day prices to <date>, adjusted for splits, ..."; otherwise a learner comparing with a broker's chart sees different numbers. (b) "<date>" is the last bar date, which is at least 31 days old: true as written. (c) Sample data must keep "Source: Sample data" and never a real exchange name.

## 8. Notes

- The `age` label in `companies.ts` ("Delayed about 15 minutes", "End-of-day prices") describes TradingView only; own mode overrides it correctly in `market-desk.tsx` and `company-picker.tsx`.
- `MAX_BARS = 500` is about two years of daily bars; fine.

## Live re-check of terms, 18 December 2026

- NSE website terms: now quoted in data-sources.md (no display without NSE's prior written permission). Fetch was redirected to www.nseindia.in; confirm on nseindia.com in a browser.
- BSE terms page: 200, but the text loads by script; clause still not quoted.
- FMP terms: 403 again.
