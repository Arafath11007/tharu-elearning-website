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

## Admin market data review (commit 42d8e8d), 18 December 2026

Scope: brief section 15, module README, `apps/api/app/market_fetch.py`, `apps/api/app/seed/companies.json`, `apps/api/app/seed/market.py`. Provider docs read on 18 December 2026.

### A. Twelve Data adapter

- Checked against https://twelvedata.com/docs/market-data/time-series and https://twelvedata.com/docs/introduction (read 18 Dec 2026).
- Correct: endpoint, `interval=1day`, `order=asc` (default is desc, so it is needed), `outputsize=5000` (max is 5000), `start_date`/`end_date` format, `mic_code`, header `Authorization: apikey <key>` ("Authorization: apikey your_api_key"), error body `{code, message, status}`.
- `adjust=splits`: valid ("all, splits, dividends, none"; default splits). Note: the docs do not say whether Indian **bonus issues** count as splits. Ask Twelve Data in writing; test on Reliance around the Oct 2024 1:1 bonus. Risk: should fix (before real mode).
- ISIN lookup: "Look up an instrument by its International Securities Identification Number (ISIN). Available on all plans." Answers the open question in the README: yes. Remove "Check with Twelve Data that ISIN lookup is in the plan" from README line 75. (FIGI is Ultra/Enterprise only; not used, fine.) Note: the endpoint itself says "available on the Basic plan and above", and whether BSE/NSE data is in a given plan is a separate question: confirm with Twelve Data.
- Fix (should fix): treat body `code` 404 ("the requested data doesn't exist") as no data and return `[]`, like the current 400 check. The 400 match on the word "data" in `message` is fragile: any 400 whose message mentions "data" is silently swallowed. Prefer: 404 -> `[]`; 400 -> show the provider's `message` (it never contains the key) so the admin sees a bad symbol.
- Fix (should fix): Bajaj Finance and Kotak have no ISIN, so they fall back to `symbol=BAJFINANCE&mic_code=XBOM`. Fill the ISINs (section C) rather than rely on the fallback; `M&M` as a Twelve Data symbol is unverified.
- Note: 8 s pause fits 8 requests a minute; 44 companies take about 6 minutes. Fine for a monthly cron.

### B. Massive adapter

- Checked against https://massive.com/docs/rest/stocks/aggregates/custom-bars and https://massive.com/docs/rest/quickstart (read 18 Dec 2026).
- Bearer header: **yes**. Quickstart: "You can include your API key in two ways: ... Header: `Authorization: Bearer YOUR_API_KEY`". Correct as written.
- Correct: path `/v2/aggs/ticker/{ticker}/range/1/day/{from}/{to}`, `adjusted=true` ("By default, results are adjusted", split adjustment), `sort=asc`, `limit=50000` (max 50000), `next_url` paging, `t` as window start in ms converted to `America/New_York` date (right for daily bars).
- Note: docs show only `"OK"` as `status`; accepting `"DELAYED"` too is harmless. Docs do not say whether `next_url` carries the key; sending the header on each page (as the code does) is the safe way. `follow_redirects=False` is fine.
- No fix needed. Risk: none beyond the licence (data-sources.md).

### C. The 44 companies

- Checked: every ISIN against the ISO 6166 check digit (script, all 42 filled ones pass), and against my knowledge of the listings. I could not open NSDL/BSE pages live in this review, so treat the list below as "consistent", not "verified against the depository".
- India (20 with ISIN): Asian Paints INE021A01026, Axis INE238A01034, Bharti INE397D01024, HCL INE860A01027, HDFC Bank INE040A01034, HUL INE030A01027, ICICI INE090A01021, Infosys INE009A01021, ITC INE154A01025, L&T INE018A01030, M&M INE101A01026, Maruti INE585B01010, NTPC INE733E01010, Reliance INE002A01018, SBI INE062A01020, Sun Pharma INE044A01036, TCS INE467B01029, Tata Steel INE081A01020, Titan INE280A01028, Wipro INE075A01022: all match the current post-split ISINs as I know them.
- US (22): all ISINs match the listed share class (GOOGL class A US02079K3059, Disney post-2019 US2546871060, WMT on Nasdaq since Dec 2025). Exchanges NASDAQ/NYSE correct.
- **Not verified, should fix:** Bajaj Finance (ISIN changed with the 2025 split; new one believed to be INE296A01032, confirm), Kotak Mahindra Bank (empty; check whether its 2025-26 split changed the ISIN, and the sample base 2000 may then be stale). Check both on bseindia.com or nsdl.co.in before real mode.
- Note: sample base prices are close to recent real levels. That matters for section D.

### D. Sample bars with real company names

- Found: a seeded random walk around a base price near each stock's real level, about one year of weekdays, ending more than 35 days back, caption "Sample prices, not real".
- Risk: **should fix**. Data licence: none needed. SEBI: the bars are not real data, but a chart of "Reliance Industries" near its real price with invented moves can be read as a real chart, screenshot without the caption, and it shows a false history for a named listed company on a commercial site. Our rules: an invented price path tied to a real name is close to "invented numbers" (CLAUDE.md). Also the walk skips exchange holidays, so it does not match any real calendar.
- Recommendation (simpler and safer): in sample mode show **invented companies** ("Sample Company A", market India/US, no real ticker, no ISIN), with base prices that are obviously round (for example 100). Keep the real company list for real mode and the TradingView chart only. If the owner wants real names in sample mode, it needs the lawyer's view already pending under brief section 12, and at minimum a caption on the chart image itself, not only below it. Record in decisions.md.

### E. Licence fields required for real mode

- Provider name, attribution text, licence reference, tick: necessary, not enough. Should fix:
  1. **Licence expiry or review date**; real mode stops (falls back to sample) after it. Licences are term-based.
  2. **Scope ticks**, separately: public display on a commercial website; markets/exchanges covered (India BSE/NSE, US). A Twelve Data key without the Redistribution add-on, or NSE data without NSE's written permission, would pass the current single tick.
  3. Per-source attribution: CSV uploads can come from a different source than the API provider; the caption should use the attribution of the source each company's bars came from.
  4. A free-text "who confirmed and when" (owner's name and date stored automatically) for the audit trail.
  5. Keep the 30-day delay enforced in code regardless of the licence (SEBI circular of 8 May 2026); the licence fields must not switch it off.
- Needs a lawyer or a written answer from the provider: whether the chosen plan allows public display to paying and non-paying visitors on a course-selling site. The tick records the owner's claim; it does not make it true.
