# Test review

- [Market data and companies in the admin, 18 December 2026](#market-data-and-companies-in-the-admin-18-december-2026): current; T29 to T34 closed in the retest at `43a6230`.
- [Market chart module, 18 December 2026](#market-chart-module-18-december-2026): T24 to T28, see the status update in the section above.
- [Retest, 18 December 2026](#retest-18-december-2026): redesign, closed.
- [Redesign, 17 December 2026](#redesign-17-december-2026): first round.
- [First version, 16 December 2026](#first-version-16-december-2026): closed.

# Market data and companies in the admin, 18 December 2026

Tested: branch `market-chart-module` at `3c80536`, web build `uIUkVkgNparxm1MgtlPCA`, migration `0010`. The running web and API source matches the branch (`diff -rq` on the copied folders: no difference).

**Result of the first round: fail, one major (T29).** Five minor findings (T30 to T34). Everything else in the task passed. The dev database is back as it was: `tradingview`, sample mode, no key, no real bars, companies as seeded, no enquiries.

## Retest at 43a6230, 18 December 2026

Web and API rebuilt; the running source matches `43a6230` (`diff -rq`: no difference), migration `0010`. I repeated the original steps below.

**Result: pass. T29 to T34 are all closed, and there are no new findings.**

| ID | Status | Evidence from the retest |
|---|---|---|
| T29 | Closed | On Create, each case now shows its own field message: `probe test` "Write it like BSE:RELIANCE…", `SAMPLE:X` "SAMPLE: is kept for the invented sample companies…", `NASDAQ:PRB` "BSE and NSE companies belong to India…", `INE002A01019` "This is not a valid ISIN…", `US0378331005` "Indian ISINs start with IN.". A real duplicate (`BSE:ASIANPAINT`) still says "already in the list". Nothing was saved. |
| T30 | Closed | All three now use each market's own date. With an end date of 17 Dec, at 17 Dec 18:00 UTC both markets are real, with no notice and no refusal. From 20:00 UTC to 18 Dec 04:30 UTC, India is sample and the US real, the notice names India only, and a fetch is allowed for the US only (`open_markets`). At 05:30 UTC both are sample, the notice names both, and the fetch is refused. |
| T31 | Closed | The caption shows the credit line exactly as written, once: "…Source: Other (test). Chart software: TradingView Lightweight Charts." On a phone: "…Source: Other (test). Chart software: TradingView." The admin help for Data provider now says it is not shown on its own. |
| T32 | Closed | "Show in the company list" is ticked on Create; the new company saved as "is in the chart's company list". |
| T33 | Closed | On a sample company, the symbol and ISIN are `readonly` and the market is `disabled`, with a hidden field. A forged save still leaves the row unchanged. |
| T34 | Closed | The message is now: "…One company keeps one source. To switch, upload again with "Replace this company's real prices" ticked." No double full stop, and no "Correct the file". Replace still works: 60 rows, new source. |

Side effects checked: add, edit, reorder and hide a company; hidden company prices return 404; no upload form on a sample company; a forged upload to a sample company is refused; sample bars unchanged. Own mode made 0 requests to TradingView. T26 (the phone caption wording) is unchanged and stays with the strategist.

Suites: API 343 passed, ruff, format and mypy clean. Web: typecheck and lint clean, 130 passed. e2e, all projects with WebKit: 312 passed, 2 skipped, 11.1 minutes.

Clean-up: test company, its prices and all real bars deleted. Settings and profile restored (`tradingview`, sample mode, no key); only `updated_at` and the id sequence differ from the snapshot. 2080 sample bars, 0 real, 0 enquiries.

## First round at 3c80536

## Findings

| ID | Severity | Where | Summary | Owner |
|---|---|---|---|---|
| T29 | major | Admin, Chart companies, new company | Every validation error on a new company is shown as "this symbol is already in the list" | backend-developer |
| T30 | minor | Licence end date | Three parts of the code use three different "today"s | backend-developer |
| T31 | minor | Own chart caption, real prices | "Data provider" is not shown, although the admin says it is; the caption reads "Source: X. Source: Y" | frontend-developer, strategist |
| T32 | minor | Admin, new company | "Show in the company list" starts unticked, so a new company is saved hidden | backend-developer, ui-ux-engineer |
| T33 | minor | Admin, sample company | Symbol, market and ISIN look editable; changes are dropped without a word | backend-developer, ui-ux-engineer |
| T34 | minor | Admin, CSV upload | The source or adjustment conflict message ends "upload again.." followed by "Correct the file" | backend-developer |

### T29, major: a new company's errors all say "already in the list"

Steps: admin, Market chart, Chart companies, Create. Name "Probe Two", market India, exchange BSE, and one of: symbol `probe test`; symbol `SAMPLE:X`; symbol `NASDAQ:PRB` (wrong market); ISIN `INE002A01019` (bad check digit); ISIN `US0378331005` for India. Save.

Expected: the field message, for example "BSE and NSE companies belong to India, NASDAQ and NYSE ones to the US." (the edit page shows exactly that for the same input).

Actual: in all five cases the only message is "Nothing was saved yet. Not saved: this symbol is already in the list for this market. Open that company instead." No field is marked. The owner is told the wrong reason and cannot find the real one.

Evidence: `apps/api/app/admin/views.py`, `MarketCompanyAdmin.insert_model` catches every `ModelValidationError` and replaces it with the duplicate message, so the errors from `check()` never reach the form. Nothing was saved in any case (database checked).

### T30, minor: the licence end date is read in three time zones

`services.served_kind` uses each market's own date (India in IST, US in New York), `licence_notice` in the admin uses the IST date, and `market_fetch.refusal` uses the UTC date. Measured with an end date of 17 Dec 2026, calling the three functions in the API container:

| Time (UTC) | India served | US served | Admin says "the licence ended, the chart shows sample prices" | Fetch refused |
|---|---|---|---|---|
| 17 Dec 20:00 | sample | real | yes | no |
| 18 Dec 02:00 | sample | real | yes | yes |
| 18 Dec 04:30 | sample | real | yes | yes |

So for some hours the admin says the whole chart is back on sample while US visitors still get real prices, and from 18:30 to 24:00 UTC a fetch still runs, and fetches Indian prices, after the Indian licence day has ended. Expected: one rule for "the last day of the licence", used by all three. Fix: backend-developer; a line in `docs/decisions.md` on which zone counts.

### T31, minor: the "Data provider" is not under the chart

Steps: real mode, India ticked, Data provider "Probe Data Ltd", a CSV uploaded with source "Other CSV" and credit line "Source: Other (test)". Home, own chart, India.

Expected (admin help for Data provider: "It is shown under the chart"): the provider name, then the credit line.

Actual caption: "Daily prices to 10 Nov 2026, at least 35 days old, adjusted for splits. An example, not a recommendation. Source: Other CSV. Source: Other (test) Chart software: TradingView Lightweight Charts." The API returns `provider_name: "Probe Data Ltd"`, but `apps/web/components/market-chart.tsx` line 21 builds the caption from `prices.source`. With a credit line that itself starts "Source:", the word is doubled, and there is no full stop before "Chart software". Either show the provider name or change the admin help; strategist to choose the words.

### T32, minor: a new company is hidden unless the box is ticked

The Create form has "Show in the company list" unticked (the database default is true). Saving a valid new company gives "Saved. ... is hidden from the company list." An owner who adds a company expects to see it. Expected: ticked by default.

### T33, minor: a sample company's locked fields look editable

On "Sample company A", the symbol, market and ISIN fields are ordinary editable inputs (`readOnly` false, `disabled` false). Typing `BSE:FORGED`, market US and an ISIN and saving gives "Saved. ..." and the row is unchanged (checked in the database). The lock works, which is what matters, but the form should show the fields as fixed, or say the change was ignored.

### T34, minor: conflict message wording on CSV upload

Uploading with another source or adjustment without Replace: "Nothing was loaded. The prices already stored for this company came from "Probe CSV", not "Other CSV". One company keeps one source. To switch, tick "Replace this company's real prices" and upload again.. Correct the file, then upload it again." Double full stop, and "Correct the file" is wrong advice here: the file is fine.

## What passed

Admin, Chart companies:
- Add, edit, reorder (Position -5 puts it first in the API list and on Home) and hide. Hidden: gone from the list, and `/market/bars` for it returns 404. Edit shows the right field messages for bad symbols, wrong market, bad ISIN check digit and `SAMPLE:`. Lower case and spaces are tidied (`bse: probetest ` saved as `BSE:PROBETEST`).
- Sample companies keep their symbol, market and ISIN even with a forged form (see T33), and have no upload form. A forged upload to a sample company is refused (400, "This is an invented sample company"), and its 260 sample bars are unchanged.
- The site refreshes after a save: the new company was on Home 91 ms after the save, and gone after hiding.

Admin, Market data:
- Real mode is refused with each of these missing on its own: provider, credit line, licence reference, end date, both market ticks, the licence tick, and with spaces only. Nothing is saved.
- Who confirmed and when: set on the first save with the tick ("Licence confirmed: by admin on 18 Dec 2026, 16:50 India time."), kept on later saves and on a reference change, cleared when the tick is removed.
- Per-market ticks: India only gives 23 real India companies and 4 sample US ones in `/market/companies`; Home shows real India and "Sample company A" for the US. `SAMPLE:A` in India returns 404 in that state.
- An end date in the past (1 Dec, and yesterday) puts both markets back on sample, with the notice "The licence ended on 1 Dec 2026, so the chart shows invented sample prices again."

The API key (typed `tdkey-PROBE-…`):
- Stored as a Fernet token (120 characters, starts `gAAAAA`), not in plain text.
- Not in the edit page, list, details or admin home, as the key or as part of the token. The page says only "API key: a key is saved (hidden)." An empty box keeps the same token; `REMOVE` deletes it.
- 0 matches for the key in the api, web and db logs for the test period.
- A token that cannot be decrypted: `python -m app.market_fetch` exits 1 with "The saved API key can't be read; enter it again.", and saves that as the result.

Fetch now and `app.market_fetch` refuse, exit 1, each with its own message: in sample mode, with CSV files as the source, and with no key. "Fetch now" in sample mode is refused on the page, and there is no Fetch button then. No provider was called: every run stopped at a refusal.

CSV upload in the admin: refused, with nothing loaded, for a Saturday, a future date, a non-number, the wrong header, no rows, high below close, a repeated date, 5.2 MiB (over 5 MB), a binary file, a formula in the date cell, no source, no credit line and a credit line of spaces. 60 good days loaded; a file with a 50% drop and 24 days newer than the 35-day limit loaded with both warnings on the page. Another source or adjustment is refused without Replace and accepted with it (old rows replaced, 60 left). An upload without an Origin header gets 403.

Home:
- Own and sample: only "Sample company A" and the other invented companies, captioned "Invented company and prices. An example for learning to read a chart, not a recommendation."
- TradingView: the picker lists 44 real companies and no sample company.
- Requests to TradingView: off 0, own (sample, mixed and expired) 0, TradingView 241.
- The own chart's top edge did not move while it loaded at 360, 390, 768 and 1440 px (T24's jump is gone). Phone width: no horizontal scroll (scroll width 412 at 412).

Legal texts: Disclaimer and Privacy are one text that covers off, own with sample or real prices, and TradingView. Privacy now says "We do not keep a record of which company that was", and mentions the provider fetch.

## Earlier findings, rechecked

- T24: closed. No movement while the own chart loads; Lighthouse CLS 0.
- T25: closed. The Privacy sentence is now true (see above), with the proxy-log rule in the module README.
- T26: still open, smaller. The phone caption in own mode is "Chart software: TradingView." The strategist should say whether that is clear enough.
- T27: closed. A second source for one company is refused (see CSV upload).
- T28: closed. A non-number now says "'abc' is not a number"; a missing `symbol` says "Choose a company from the list." on the field `symbol`.
- T23 was not rechecked.

## Suites and Lighthouse

- API: 332 passed; ruff check, ruff format and mypy clean.
- Web: typecheck and lint clean, 129 tests passed.
- e2e, all projects with WebKit: 312 passed, 2 skipped, 10.5 minutes.
- Lighthouse 13.9 mobile, Home, own mode, sample prices, two runs: 100 in every category both times, LCP 0.9 s, CLS 0, TBT 20 and 50 ms.

## Not checked

- A real provider call: the task forbids it, and the mocked tests cover the HTTP part.
- A real `SECRET_KEY` change with a restart; the can't-be-read case was made by writing a bad token into the database.
- A fetch actually running from "Fetch now" (it would call a provider), so the one-at-a-time rule was not tested.
- A real licence end date in the US zone in the browser; T30 was measured by calling the functions with fixed times.

## Clean-up

The test company, its bars and all real bars deleted; the settings row and profile set back to the values saved before testing (only `updated_at` and the id sequence differ). 2080 sample bars, 0 real, 0 enquiries. No program of mine left running.

# Market chart module, 18 December 2026

Tested: branch `market-chart-module` at `5bac0f1`, web build `PtNY7wNrEOwCoPc69okQn`, migration `0007`. The running web and API source is the same as the branch.

**Result: pass.** No blocker or major finding. Five minor findings (T24 to T28). The dev database is back on `tradingview`, with `market_bars` empty and no enquiries.

## Findings

| ID | Severity | Finding | Owner | State |
|---|---|---|---|---|
| T24 | Minor | The own chart pushes itself down when its caption arrives | frontend-developer | Open |
| T25 | Minor | Privacy says we do not receive the chosen company, which is untrue in own mode | strategist | Open |
| T26 | Minor | On phones the own caption says "Chart: TradingView." | strategist, ui-ux-engineer | Open |
| T27 | Minor | A symbol loaded from two sources is captioned with one of them | backend-developer | Open |
| T28 | Minor | Two importer and API messages are not plain | backend-developer | Open |

### T24. The own chart pushes itself down when its caption arrives

- **Steps:** source `own`, sample prices for Asian Paints, open Home at 390 px.
- **Expected:** the chart stays where it is. **Actual:** when the prices arrive, the caption grows from the loading text to four lines and the chart moves down. Measured: 20 px at 360, 19 at 390, 0 at 768, 11 at 1440.
- **Evidence:** Lighthouse layout shift is 0.05 in all three runs, all from `div.plot`. In TradingView mode it is 0.025, and with the chart off 0. Still under 0.1.

### T25. Privacy says we do not receive the chosen company

- `/privacy`, "The market chart on the Home page", says: "We do not receive or keep a record of the company you choose."
- In own mode the browser asks our API for `market/bars?symbol=…` for each company chosen, so we do receive it. We do not keep it: the API logs only `GET /api/v1/market/bars 200`, without the query or the address (76 such lines checked). A reverse proxy in production may log the full address, query included, unless it is set not to.
- Suggested: "In our own chart, your browser asks our server for the company's prices. We do not keep a record of which company you chose."
- The Disclaimer is right for every mode.

### T26. On phones the own caption says "Chart: TradingView."

- At 320 and 390 px: "Daily prices to 13 Nov 2026, 35+ days old. Not a recommendation. Source: Sample data. Chart: TradingView."
- On a page whose other mode is the TradingView chart, this reads as if the prices came from TradingView. The phone text also leaves out "adjusted for splits", which the desktop caption gives.
- Desktop says "Chart software: TradingView Lightweight Charts", which is clear.

### T27. A symbol loaded from two sources is captioned with one of them

- **Steps:** load days for BSE:TCS with `--source "Source A"`, then reload one of them with `--source "Source B"`.
- **Actual:** both loads are accepted, the bars come from two sources, and the API and caption say only "Source: Source B".
- **Expected:** refuse a second source for a symbol, as the importer already does for a second adjustment mode, or name both.

### T28. Two messages are not plain

- A price that is not a number: `Not loaded: t.csv line 2: [<class 'decimal.ConversionSyntax'>]`. The other errors name the problem plainly, for example "prices must be numbers".
- `market/bars?market=india` without `symbol` gives 422 with `field: body`, "Check the details sent.", instead of naming `symbol`.
- A file with only the header prints "Loaded 0 days" and succeeds. It does no harm.

## What passed

| Check | Result |
|---|---|
| Off | Practice chart. No request to TradingView, to `market/bars` or for the chart library, also when arriving from About |
| TradingView | As in the retest above. The full browser run covers it |
| Own | 0 requests to TradingView at 320, 390 and 1440, both markets. One request to our API. The library loads only in this mode (62 KB) |
| 35-day cutoff, API | Today 18 December 2026: bars on 12 and 13 November are returned, and 16 November and 17 December are not. `last_date` is 13 November, for India and the US. The time zone cases are in pytest (`test_cutoff_follows_each_market_midnight_not_utc`, New York summer time) |
| 35-day cutoff, page | With prices loaded to 17 December, the chart and caption end at "13 Nov 2026", and the chart label reads "to 13 November 2026" |
| Adjustment | `splits`: the caption says "adjusted for splits". `raw`: it does not. Loading `splits` onto a `raw` symbol is refused, and so is any other value |
| Importer refuses | Wrong header or column order, weekend, future date, repeated date, high below close, zero or negative values, NaN and inf, text, other date formats, a symbol outside the list or in the other market, an empty source, and a file over 20 MB (26 MB tried). A 40 % jump loads with a warning. Loading a day again replaces it |
| API | Unknown symbol 404, injected text 404, bad market 422. Only the site's origin is allowed by CORS |
| Empty state | Infosys without prices: "No prices loaded yet for Infosys. Choose another company." over the practice chart, also read aloud. No Move button. Choosing TCS then draws it |
| Error state | 500, refused, bad JSON: practice chart and "Try again" in about 1.3 s. No answer: after 16.3 s |
| Captions | No sideways scroll at 320, 390 or 1440. Desktop: 2 to 3 lines. Phones: 4 lines at 390, 5 at 320. axe clean on all six |
| Move/Done | Before Move, wheel and finger scroll the page over the chart. After Move, a mouse drag pans the chart and the wheel zooms it, in Chromium, Firefox and WebKit, and a finger pans it on a phone. Moving the pointer away ends it |
| T23 in own mode | After a click inside the chart, one Tab leaves it. The chart has no tab stops of its own |
| Lighthouse, Home, own mode | Three runs, mobile, first visit, 5 s after load: performance 100 in every run, LCP 905 to 906 ms, blocking 22 to 58 ms, layout shift 0.05 (T24). Accessibility, best practices and SEO 100 |

## Suites

| Suite | Result |
|---|---|
| API | 252 passed. Ruff, format and mypy clean |
| Web | 124 passed. Types and lint clean |
| Browser, all projects including WebKit | 284 passed, 2 skipped (layout shift is measured only in Chromium), none failed, 9.5 min |

## Not checked

- A real data source or licence: there is none yet.
- The importer with a real exchange file, and the ISIN mapping.
- A real phone and a screen reader on the own chart.

# Retest, 18 December 2026

Tested: commit `188b9ed` plus the uncommitted V13 change in `apps/web/app/home.css`, web build `4ETK9wxXIU0eBhO0johQ9`. The running source is the same as the working tree.

**Result: pass.** T15 to T22 are closed. One new minor finding is open (T23). No blocker or major finding is open, so this part of Gate C passes.

## Lighthouse on Home with the chart loaded, 18 December 2026

Gap 4 from the project manager. Commit `4881327`, web build `L0Cwc0Wxgf3wlxJWaeIpd`, one run, Lighthouse 13.9 mobile, first visit with the loader. Lighthouse waited 8 s after the page loaded, so the chart could arrive: it made 119 requests to TradingView (1,526 KB), and the chart was drawing.

| Performance | Accessibility | Best practices | SEO | FCP ms | LCP ms | Blocking ms | Layout shift | Speed index ms |
|---|---|---|---|---|---|---|---|---|
| 100 | 100 | 100 | 100 | 906 | 906 | 19 | 0 | 2154 |

- The chart runs in its own frame from another site, so most of its work is not counted as blocking time on our page. Its 1.5 MB still costs a visitor's data on a phone.
- Load on the computer was 1.4 to 2.6 on 12 cores. One run only, as asked.

Owner review screenshots of this build are in `docs/review/screens/v2-4881327/`.

## T15 to T22, original steps repeated

| ID | Result |
|---|---|
| T15 | Closed. "Move the chart" then a 300 px drag moved the chart in Chromium, Firefox and WebKit at 1440 px, and a finger drag moved it on a 390 px phone. After "Done" the page stays put |
| T16 | Closed. With TradingView's WebSocket closed: practice chart and "Try again" after 10.9 s. With it silent: 9.9 s |
| T17 | Closed. With the site's scripts blocked, the practice chart and its note show on both sides in three browsers, with no control that needs scripts. When scripts never arrive, it switches after 15 s. Blocking each of the 12 script files on its own: 8 give the practice chart, 4 leave the page working with the real chart. Nothing is left saying "Loading". Scripts that arrive after 16.5 s first give the practice chart, then the real one |
| T18 | Closed. With text at 150% or 200%, at 390 x 844, 360 x 740, 360 x 640 and 320 x 568, and in windows of 320 x 256 and 844 x 390, the last company can be scrolled to and chosen with a click |
| T19 | Closed. axe finds nothing in the company list at six sizes on both sides |
| T20 | Closed. Each market's line fits on one line at every width from 1024 to 1920 px, in steps of 16, at heights 600, 800 and 1080 |
| T21 | Closed. The chart does not move when "Move the chart" is pressed, at ten widths from 320 to 1440 |
| T22 | Closed. In five runs each, the loader took 1,074 to 1,089 ms at normal speed, 1,100 to 1,173 ms on Home at 4x CPU slowdown, and 1,136 to 1,155 ms at 6x. On About: up to 1,100 ms. The 1,871 ms seen before did not happen again |

## Side effects of the fixes

| Check | Result |
|---|---|
| When to give up on the chart | Tested with a fake frame in 12 cases. No answer: practice at 15.0 s. Answer at 0.5 s, no prices: 8.5 s. Answer at 8 s: prices at 19.5 s are accepted, at 21 s refused at 20.0 s. Answer at 14 s: prices at 28 s are accepted, none means practice at 30.0 s. A first answer after 15 s is too late. All as the developer described |
| Finger over the chart | Without "Move", an upward swipe scrolls the page 235 px. While moving, a sideways swipe moves the chart and not the page. After "Done", the page scrolls again |
| Tab out of the chart | From "Done", Tab goes into the frame and out again with one press, in three browsers. After a click inside the chart it does not: see T23 |
| TradingView after the loader | First TradingView request 1,372 to 1,389 ms, after the loader ended at 1,146 to 1,162 ms. At 4x CPU slowdown: 1,481 to 1,549 ms, after 1,223 to 1,243. With no loader (reduced motion, second page, `#` link, arriving from About, a key skipping it), the chart still starts and draws |
| S1 wording | "We could not confirm that your message was sent." shows when the API cannot be reached and on a server error, in four browsers. Too many enquiries still shows its own message |
| Height tolerance (0.05 px) | Loading and practice chart heights are equal in Chromium, Firefox and WebKit at 1280 and 390 px (difference 0.0000). The tolerance hides only rounding, not a jump |

### T23. After a click inside the moving chart, the keyboard cannot leave it

- **Steps:** at 1280 px, press "Move the chart" and click inside the chart. Then press Tab 40 times, or Shift+Tab, or Escape and Tab. Moving the pointer off the chart does not help either.
- **Expected:** Tab leaves the chart. **Actual:** focus stays in TradingView's frame in Chromium, Firefox and WebKit. When the pointer leaves, the frame becomes `inert` with the focus still inside it, so Tab does nothing at all. A click on the page frees it.
- **Why minor:** only someone who has just used the mouse gets here, and a click gets them out. Keyboard alone gets in and out with one Tab. It still fails WCAG 2.1.2 for people who switch between mouse and keyboard.
- **Test:** `e2e/tests/market-chart.spec.ts`, "after a click inside the moving chart, Tab still leads out of it", fails in Chromium and Firefox until fixed.

## Suites and Lighthouse

| Suite | Result |
|---|---|
| API | 214 passed. Ruff, format and mypy clean |
| Web | 119 passed. Types and lint clean |
| Browser, full run in one block | 264 passed, 2 skipped (layout shift only in Chromium), none failed, in 8.6 min. The ui-ux-engineer was using the site at the same time. Nothing odd, so no rerun |
| Browser, added for T23 | 1 test, fails as expected |

Lighthouse 13.9 mobile, first visit with the loader, three runs each. Load on the computer was 2.4 to 5.9 on 12 cores.

| Page | Performance (runs) | Blocking ms | LCP ms | Others |
|---|---|---|---|---|
| Home | 100 (100, 100, 100) | 18 | 906 | 100 |
| About | 99 (99, 99, 99) | 18 | 2072 | 100 |
| Courses | 100 (100, 100, 100) | 41 | 905 | 100 |

Layout shift 0 everywhere. **Note:** the chart now starts after the loader. Lighthouse ended before it in all three Home runs (0 or 1 TradingView request), so these Home numbers do not include the chart. On 17 December, with the chart included, Home scored 100 simulated and 98 with a real slowdown.

## Clean-up

Settings are as before: market chart on, "Every syllabus is open to read." with "See the courses" to `/courses`. 0 enquiries in the database. No test details in the API or web logs.

# Redesign, 17 December 2026

Tested: commit `ac3f7ee`, web build `QcbsqFPr7EGcpRqpg9SwF`. The running site and API have the same source as that commit.

**Result: fail.** No blocker, but two major findings are open (T15, T16), both in the market chart. Everything else asked for passes, apart from six minor findings. With the market chart switched off, as it will be at launch, neither major finding can occur.

## Findings

| ID | Severity | Finding | Owner | State |
|---|---|---|---|---|
| T15 | Major | "Move the chart" does nothing | frontend-developer | Closed 18 Dec |
| T16 | Major | A chart that gets no prices stays blank, and counts as loaded | frontend-developer | Closed 18 Dec |
| T17 | Minor | If the site's scripts fail, the chart area says "Loading" for ever | frontend-developer | Closed 18 Dec |
| T18 | Minor | With text at 200%, the company list is cut off on a phone | frontend-developer | Closed 18 Dec |
| T19 | Minor | axe: on a phone, the company list scrolls but cannot be reached with Tab | frontend-developer | Closed 18 Dec |
| T20 | Minor | The headline needs three lines on common laptop widths | ui-ux-engineer | Closed 18 Dec |
| T21 | Minor | Pressing "Move the chart" makes the chart jump at 1280 px | frontend-developer | Closed 18 Dec |
| T22 | Minor | On a slow phone the loader can last longer than 1.2 s on Home | frontend-developer | Closed 18 Dec |
| T23 | Minor | After a click inside the moving chart, the keyboard cannot leave it | frontend-developer | Open |

### T15. "Move the chart" does nothing

- **Steps:** open Home, wait for the market chart, press "Move the chart" (or the chart itself) and drag sideways.
- **Expected:** the chart moves. **Actual:** the button changes to "Done" and the yellow line appears, but the chart does not react. No part of TradingView's chart can be used with mouse or touch.
- **Evidence:** a 300 px drag changed 0 pixels in Chromium, Firefox and WebKit. A sideways finger drag in Chromium also did nothing.
- **Cause:** `.plot-loading` fades to `opacity: 0` but still lies over the frame and takes every press (`app/home.css`, line 94). With `pointer-events: none` added in the test browser, the same drag changed about 28,300 pixels in all three.
- **Why major:** it is a control that does not work, which `CLAUDE.md` forbids. The suite did not cover it.
- **Test:** `e2e/tests/market-chart.spec.ts`, "Move the chart lets the visitor reach the chart...", fails until fixed. After the fix, check again that a finger scrolls the page over the chart, and that Tab can leave it.

### T16. A chart that gets no prices stays blank

- **Steps:** let TradingView's page load but block its WebSocket, as some company networks and blockers do. Open Home.
- **Expected:** after 15 seconds, the practice chart with its explanation (WEB-9). **Actual:** after about 6 seconds the chart counts as loaded. The visitor sees an empty area with a spinner, under "End-of-day prices". Still the same after 40 seconds. "Try again" never appears.
- **Cause:** `components/market-chart.tsx` treats `tv-widget-load` as success after 5 seconds, even without a price.
- **Test:** same file, "a chart that loads but gets no prices...", fails until fixed.

### T17. If the site's scripts fail, the chart area says "Loading" for ever

- **Steps:** block `/_next/static/*.js` with JavaScript on, and open Home with the chart switched on.
- **Expected:** the practice chart. **Actual:** "Loading the Asian Paints chart from TradingView" stays, with a market switch and company button that do nothing. The rest of the page and the loader are fine. With JavaScript off, the practice chart shows correctly.

### T18. With text at 200%, the company list is cut off on a phone

- **Steps:** Firefox, default text size 32 px, window 390 x 844. Open Home and press the company button.
- **Expected:** the list can be read and scrolled. **Actual:** the search box ends at the lower edge and the list starts 41 px below it. The dialog cannot scroll. "Choose a company" breaks inside "company". The same happens at 320 x 256, which is 400% zoom on a laptop.
- **Limits:** text at 150% is fine, down to 360 x 640. Typing a name and pressing Enter still works.

### T19. The company list on a phone fails one axe rule

- **Steps:** open the list at 390 px and run axe.
- **Actual:** `scrollable-region-focusable` on `.company-scroll`, on both market sides. 1440 passes. The arrow keys do scroll the list from the search box, so a keyboard visitor is not stuck.

### T20. The headline needs three lines on common laptop widths

- **Steps:** open Home at any width from about 1040 to 1320 px, for example 1280 x 800.
- **Actual:** "night." drops to a line of its own and pushes the chart down. It fits on two lines at 1340 and above. Decide whether this is intended.

### T21. Pressing "Move the chart" makes the chart jump

- At 1280 px the button becomes narrower ("Done"), the note beside it goes from three lines to two, and the chart jumps up 11 px under the pointer.

### T22. On a slow phone the loader can last longer than 1.2 s on Home

- With the CPU slowed 4 times, Home showed it for 1,140 to 1,492 ms in five runs, with one late frame of about 470 ms. At 6 times: 1,169 to 1,264 ms, and once 1,871. About stayed between 1,085 and 1,148.
- At normal speed it takes 973 to 1,084 ms in three browsers. It always ended by itself.

## Retest of T11 to T13

| ID | Result |
|---|---|
| T11 | Closed. At 390 px the enquiries list is 372 px wide and reads as cards. Weeks, Lessons, Courses and Common questions too. At 768 px: 510 px. No sideways scroll |
| T12 | Closed. A red notice shows on the admin's first page and above the list, at 390, 768 and 1280, and "Not sent" is red and visible. I marked the enquiry as failed in the database instead of stopping a mail server; the API tests cover the sending |
| T13 | Closed. Logging in from an alert's link opens that enquiry. Links to other sites after the login are ignored |

## What passed

### Automated tests

| Suite | Result |
|---|---|
| API | 214 passed. Ruff and mypy clean |
| Web | 114 passed. Types and lint clean |
| Browser, as committed | 232 passed, 2 skipped (only Chromium measures layout shift), none failed. Chromium, Firefox, WebKit, 360 px phone |
| Browser, added now | 5 tests: 3 pass (switch off, announcement, half-filled link), 2 fail for T15 and T16 |

### Market chart

| Check | Result |
|---|---|
| Choosing | Mouse, keyboard and touch work for both markets, with the right colours, data age and spoken message. "M&M" and "L&T" load |
| Frame never answers, 404, its scripts blocked, very slow network | Practice chart after about 15 s, with the reason and "Try again" |
| Offline | Practice chart at once. "Try again" works once back online |
| Switched off in the admin | No request to any TradingView address on Home, on both sides or when arriving from another page. The address is not in the page either. axe and width pass at 320 to 1920 |
| Other pages | No request to TradingView |
| Scrolling over it | Wheel and finger scroll the page |
| Content policy | The only outside address allowed is `frame-src https://www.tradingview-widget.com` |
| Cookies | None set. The frame stores six `localStorage` entries and one `sessionStorage` entry of its own: use these for the gap in the Privacy text |

### Announcement

Edits show on the site at the first load after saving. A dismissed bar stays away after reloading and on other pages, and returns when the text changes. Blank text leaves no bar and no gap. A link with only words, only a page, or another site's address is refused with a reason. HTML in it shows as text. The longest text fits at 320 px.

### Loader and scrolling

- Plays once, on the first page only. Not on legal pages, 404 or a link with `#`. Never with reduced motion or without JavaScript.
- With scripts blocked or never answering, and with browser storage blocked, it still ended and left the page usable.
- Wheel, click and key end it in 85 to 130 ms, and the input reaches the page.
- No scroll library and no script that stops the wheel or touch. Content is complete without JavaScript, with reduced motion, and after jumping to the end.

### Accessibility and layout

- **axe:** 92 runs, by day and by night, at 390 and 1440, including open lists, form states and failed chart. Only T19. Contrast that axe cannot judge over gradients was only checked by eye.
- **Keyboard:** 16 page and size combinations, about 520 stops. Every stop has a visible ring and nothing traps focus. On the eight combinations I repeated with time for scrolling to finish, no stop was off screen or behind the header. The honeypot is never reached. Escape closes the list and returns focus.
- **Width:** no sideways scroll at 320, 360, 390, 768, 1024, 1440 and 1920, on 13 addresses and Home by night, in three browsers: 294 checks. With text doubled: 78 checks, all pass.

### Lighthouse, mobile

Lighthouse 13.9, Chrome, first visit with the loader, median of three. Load on the computer was between 2.7 and 4.2 on 12 cores. No run needed repeating.

| Page | Performance (all runs) | Blocking ms | LCP ms |
|---|---|---|---|
| Home, India, chart on | 100 (100, 100, 100) | 20 | 905 |
| Home, US, chart on | 100 (100, 100, 100) | 28 | 909 |
| Home, chart off | 100 (100, 100, 100) | 32 | 906 |
| Home, chart on, CPU and network really slowed | 98 (98, 98, 98) | 54 | 1722 |
| About | 99 (99, 99, 99) | 45 | 2053 |
| Courses | 100 (100, 100, 100) | 68 | 905 |
| Market foundations | 100 (100, 100, 100) | 45 | 906 |
| Reading price action | 100 (100, 99, 100) | 87 | 907 |
| Risk and position sizing | 100 (100, 100, 100) | 43 | 906 |
| US stocks from India | 100 (100, 100, 100) | 41 | 906 |
| Contact | 100 (100, 100, 100) | 40 | 906 |
| Disclaimer | 100 (100, 100, 100) | 54 | 907 |
| Privacy | 100 (100, 100, 100) | 55 | 906 |
| Terms | 100 (100, 100, 100) | 51 | 905 |
| Refunds | 100 (100, 100, 100) | 51 | 906 |

Accessibility, best practices and SEO were 100 wherever measured (the slowed run measured only performance). Median layout shift was 0.025 on Home with the chart on and 0 on inner pages. The chart did load in the Home runs I opened (119 TradingView requests).

### Enquiries, security and compliance

- **Form:** a real enquiry from a course page reached the database and the admin with every field. Errors, honeypot, limit, offline and server error pass in the browser suite.
- **Personal data:** none of my test details appear in the API, web or database logs. The development database log still has one invented entry from 16 December, 14:46 UTC, a leftover from the test that found T6.
- **Headers and CORS:** as specified on site and admin. Another site's address is refused.
- **Dependencies:** `npm audit` (web, e2e, root) and `pip-audit` find nothing. No secrets found in the current files.
- **Text:** no profit claims, win rates, calls, testimonials or false urgency on 13 pages. Risk notice everywhere, "invented" and "not a recommendation" on the charts, placeholders marked.

### New York times

Home is right on ten dates from March 2026 to November 2027, on both sides of each clock change, for visitors in India, Los Angeles and Auckland. Opening is 8 pm in winter and 7 pm in summer, checked against Python's time zone data. About names the right next change. Home turns to its night side at 7 pm and back at 6 am, Indian time.

## Not checked

- A real phone, Safari on Apple devices, a screen reader, and browser zoom by hand (tested as narrow windows).
- A real network that blocks TradingView's prices; I simulated it.
- A stopped mail server for T12, HTTPS, and a public server.
- Keyboard use inside TradingView's chart, beyond confirming that Tab leaves it.
- axe in the admin.
- Whether the chart and its stored data are allowed: question for the lawyer.

## To re-test

After T15 and T16 are fixed, repeat their steps and run `npm test` in `e2e`. All of it should pass.

# First version, 16 December 2026

Retest of TST-1, TST-2 and TST-3, 16 December 2026. Tested: commit `0b9b58a`, web build `fVK3vicMsHYZJohkUpOmr`. The first round tested `452df10`.

**Ready for the owner to review: yes.** All ten earlier findings are fixed, and no blocker is open. Tell him that the enquiries list does not work on a phone yet (T11).

**Ready for the public: no.** Before launch:

1. Fix T11. T12 should go with it, because a failed email is easy to miss.
2. Send alerts through the real mail provider, and check that they arrive, are not marked as spam and can be replied to. I could only test with a local mail catcher.
3. Finish what only the owner and lawyer can do: the list in [status.md](project/status.md) under "Blocks launch". The legal pages still show six different gaps in brackets.
4. Check the real server: HTTPS, HSTS, the proxy setting for visitor addresses, backups, speed, and the form from a phone on mobile data.
5. Check once on a real Android phone, an iPhone and with a screen reader.

## Findings

| ID | Severity | Finding | Owner | State |
|---|---|---|---|---|
| T1 | Blocker | A timetable entry cannot be saved unless all seven days are ticked | backend-developer | Closed |
| T2 | Major | The stand-in photo can be published as Rajesh's own | backend-developer | Closed |
| T3 | Minor | A failed save drops the chosen file without saying so | backend-developer | Closed |
| T4 | Minor | Unknown and draft course pages are blank without JavaScript | frontend-developer | Closed |
| T5 | Minor | Changing only the ports breaks the enquiry form | lead | Closed |
| T6 | Minor | PostgreSQL logs the whole enquiry when a write fails | backend-developer | Closed |
| T7 | Minor | A copied login cookie still works after logging out | backend-developer | Closed |
| T8 | Minor | With text at 200%, phone pages scroll sideways | frontend-developer | Closed |
| T9 | Minor | Confusing words and signs in the admin | backend-developer | Closed |
| T10 | Minor | No Content-Security-Policy on the site or the admin | both | Closed |
| T11 | Major | On a phone, the enquiries list is squeezed into a 56 px strip | backend-developer | Closed. Retested 17 December |
| T12 | Minor | An alert that failed is easy to miss | backend-developer | Closed. Retested 17 December |
| T13 | Minor | The link in an alert does not lead to the enquiry after logging in | backend-developer | Closed. Retested 17 December |
| T14 | Minor | Two documents do not know about the email alerts | lead | Fixed in `c0de229` |

### T11. On a phone, the enquiries list is squeezed into a 56 px strip

- **Steps:** log in to the admin at 390 px wide and select "Open enquiries".
- **Expected:** names and emails can be read.
- **Actual:** "Filters" takes most of the width. The list beside it is 56 px wide, so only the tick boxes show, and the search box lies over the filters. Weeks, Lessons and Common questions do the same. At 768 px the enquiries list is 194 px wide.
- **Why it matters:** alerts will often be opened on a phone. One enquiry, opened from its link, reads well there.
- **Evidence:** measured in Chromium and WebKit. Lists without filters get 356 px. The first round did not check the admin on a phone, so this is probably older than the last fixes.
- **Test:** `e2e/tests/admin.spec.ts`, "the enquiries list leaves room...", failing until fixed.

### T12. An alert that failed is easy to miss

- **Steps:** stop the mail server, send an enquiry, wait five and a half minutes, open the admin.
- **Expected:** a notice that an email could not be sent.
- **Actual:** only the words "Not sent" in the last column. No banner appears, the admin's first page says nothing, and at 1280 px wide the column is partly or fully cut off. The enquiry itself is safe and counted as new.

### T13. The link in an alert does not lead to the enquiry after logging in

- **Steps:** while logged out, open the link from an alert and log in.
- **Expected:** that enquiry. **Actual:** the admin's first page. A second tap on the link works. With T11, this is the usual path on a phone.

### T14. Two documents do not know about the email alerts

- `docs/project/status.md`, question 1, still says that an email alert "would be new work".
- `docs/content-to-verify.md` does not list the "[email provider]" gap in the new privacy text.

## Retest of T1 to T10

I repeated the original steps in a separate clone, except T8, which changes nothing.

| ID | Result now | Guarded by |
|---|---|---|
| T1 | The Monday to Friday entry can be renamed and a Friday entry saved, in Chromium, Firefox and WebKit. Once published, it showed on About at the first load. With no day ticked: "Tick at least one day." | pytest, e2e |
| T2 | Refused: "The photo is still the stand-in, not you. Upload your own photo first." A real upload works and loses the caption | pytest |
| T3 | The form says "The file you chose was not kept. Choose it again." and keeps the current photo. A file over 5 MB is refused before sending. If that check is skipped, a page inside the admin explains it | pytest, e2e (new) |
| T4 | Unknown, draft and odd addresses show the full page with header, footer, language, `noindex` and 404, with JavaScript on and off in three browsers. Publishing a course shows it at once, and making it a draft hides it at once | e2e |
| T5 | With only the three ports changed, the form stored an enquiry and the sitemap had the right address | e2e (new) |
| T6 | A refused write logs the error code and the statement without values. No personal data in any log | e2e (new) |
| T7 | The copied cookie is sent to the login after logging out | pytest |
| T8 | No sideways scroll on 13 addresses at 8 widths from 320 to 1440, in Firefox and Chrome with the text size doubled (208 checks), and in Chrome at 150% (104). All header links are visible | e2e (new) |
| T9 | Every point on the list is fixed | pytest, e2e (new) |
| T10 | Both have a policy. Scripts, pictures and requests to other sites are blocked, and nothing on the site or admin breaks | pytest, vitest, e2e (new) |

- **T9, one leftover:** lists can show "Not published yet" beside "Published", the first for the entry and the second for its status. Better words would help, but it does no harm.
- **T10, inline scripts on the site are acceptable for this version.** The site has no accounts, keeps no secrets in the browser and never shows text from visitors. React escapes all content, and stored scripts did not run. Even an injected script could not load code from another site or send data to one. The admin, which does show text from strangers, allows no inline scripts. Look again if the site gets logins or payments.
- **T8, one limit:** a tool that enlarges only the text, without the browser knowing, still makes pages scroll sideways (151 px on About at 375). Browser zoom and the browser's own text setting are fine.

## Email alerts

Tested in a clone with the `mail` profile, following `apps/api/README.md`.

| Step | Result |
|---|---|
| Turn on | Until an address is saved, the Enquiries page and Site settings say what is missing. Six wrong addresses were refused |
| Test email | Arrived at once. The page says where it went |
| Real enquiry from a course page | The visitor had an answer in 67 ms. The email has the name, email, phone, course, question and a working link. Status: Sent |
| Reply | Goes to the visitor (`Reply-To`). The sender is the site's own address |
| Mail server down | The visitor still got "Enquiry sent" in 60 ms. Tried again after 30 and 300 seconds, then "Not sent". The test button says "The mail server did not answer." |
| Mail server back before a retry | Sent |
| API restarted while waiting | Sent after the start, once |
| Wrong host, silent host, wrong encryption | A clear message each time, after 10 seconds at most |
| Address removed | Alerts off, the Enquiries page says so, and new enquiries are still stored |
| Hostile text | Line breaks in name, email or phone and two addresses in one field are refused. HTML, mail commands and encoded headers in the rest arrive as plain text. Always one recipient, no copies |
| Honeypot | No row and no email |
| Alert address | Not in any API answer, the schema or any of 10 site addresses |
| Logs | No visitor details and no alert address in the API, web, database or mail logs |
| Production | Refuses to start when any one of four mail settings is missing, without encryption, or with an admin address that is not https. The message names the setting and never prints the password. Starts with all or none |

## Measured

### Lighthouse, mobile, production build

Lighthouse 13.8, Chrome, simulated 4x CPU slowdown. Three runs each: median, with the worst in brackets.

| Page | Performance | Blocking ms | LCP ms |
|---|---|---|---|
| Home | 100 (100) | 29 (30) | 907 (907) |
| About | 100 (100) | 40 (56) | 1731 (1731) |
| Courses | 100 (100) | 31 (54) | 755 (756) |
| Market foundations | 100 (100) | 50 (53) | 906 (907) |
| Reading price action | 100 (100) | 42 (48) | 905 (906) |
| Risk and position sizing | 100 (100) | 42 (42) | 756 (756) |
| US stocks from India | 100 (100) | 46 (54) | 906 (907) |
| Contact | 100 (100) | 43 (44) | 755 (755) |
| Disclaimer | 100 (100) | 21 (37) | 755 (755) |
| Privacy | 100 (100) | 24 (39) | 755 (755) |
| Terms | 100 (100) | 23 (26) | 755 (755) |
| Refunds | 100 (100) | 31 (37) | 755 (755) |

Accessibility, best practices and SEO were 100 in all 36 runs. Layout shift was 0. Home with the CPU really slowed (DevTools) scored 99 in all three runs.

**The earlier Home score of 73 was most likely the computer, not the page.** These runs are from the first round.

| Test | Runs | Result |
|---|---|---|
| Home, simulated | 38 | 37 scored 99 or 100. One scored 78 with 983 ms blocking |
| Home, with the CPU really slowed (DevTools) | 5 | Median 99, worst 98, blocking at most 108 ms |
| Home, ten busy programs running | 12 | Median 90, worst 82, blocking up to 719 ms |
| Contact, ten busy programs running | 12 | Median 95, worst 90, blocking up to 413 ms |

- In the run that scored 78, 961 ms went to one task that Lighthouse could not link to any script or page code.
- A busy computer lowers every page. Home drops most because it does the most work, so a busy phone will feel it there first.
- The machine was not fully idle: other agents and a desktop browser kept the load between 2 and 4.5 on 12 cores.

### Automated tests

| Suite | Result |
|---|---|
| API, pytest on PostgreSQL 18 | 164 passed. Ruff and mypy clean |
| Web, vitest | 80 passed. Types and lint clean |
| Browser, Playwright | 185 passed, none failed, in Chromium 160, Firefox 162, WebKit 27.2 and a 360 px phone. The T11 test was added afterwards and fails in all four |

New in `e2e`: doubled text, the security policy, ports and database log settings, the photo field and the question before removing. `e2e/README.md` has the commands and how to run WebKit without root.

### Layout and accessibility

Measured again on this build, except the chart's text version and reduced motion by hand, which the browser tests repeat.

- **Width:** no sideways scroll on 13 addresses at 320, 360, 375, 768 and 1440 px in three browsers: 195 checks.
- **axe:** no violations on 13 addresses in any browser, or with sections open, form errors showing and filters on.
- **Keyboard:** Home, About, Courses, a course page and Contact, at 375 and 1440. Every stop has a visible ring and is on screen, the order follows the page, and nothing traps focus. The honeypot is never reached.
- **Chart:** works by keyboard alone. Its text version has all 24 days, the notes and the sums.
- **Finger on the chart:** an upward swipe scrolled the page by 174 px and left the day at 24. A sideways drag moved day 24 to 6. Emulated touch in Chromium.
- **Reduced motion:** nothing on Home moves, and the finished chart is there at once.

### Content updates

From the first round. The browser tests repeated the database edit, and the retest repeated admin changes to the photo, timetable and a course.

- A course edited in the database showed on the second visit after 61 seconds.
- In the admin, a new photo, 13 years, an added rule, a certificate and a timetable entry each showed on About at the first load.
- With the database stopped, About still answered 200 and `/health` answered 503. Both recovered.

### US session in Indian time

Compared with Python's time zone data and a hand calculation, on the Friday before and Monday after all six clock changes from 2026 to 2028. All 12 dates match, for visitors in India, Los Angeles and Auckland.

| Date | US session, IST |
|---|---|
| Fri 6 March 2026 | 8 pm to 2:30 am |
| Mon 9 March 2026 | 7 pm to 1:30 am |
| Fri 30 October 2026 | 7 pm to 1:30 am |
| Mon 2 November 2026 | 8 pm to 2:30 am |

### Security

Repeated in the retest, except the stored script in every box: this time only the timetable and the enquiry form.

| Check | Result |
|---|---|
| Admin without a login | Every list, add, edit, detail, export and delete address on 11 pages sends you to the login. The forged cookie was refused |
| Login throttling | Five wrong tries, then 429 for 15 minutes, even with the right password |
| Cross-site requests | 403 from another site, and with no origin. Cookie is `HttpOnly` and `SameSite=Strict` |
| Stored script | Tried in every free-text box of 10 admin pages and in an enquiry. Shown as text everywhere, never run |
| Uploads | Renamed text, HTML and SVG, oversized files and a 64-megapixel picture refused. Hidden photo data and an attached script are removed |
| Uploaded PDF | Content is not inspected beyond its start and end. Served as `application/pdf` with `nosniff` |
| Links | `javascript:`, `data:`, `//` and empty addresses refused |
| CORS | Only the site's address is allowed |
| Headers | `nosniff`, frame and referrer rules on the site and admin. Both have a Content-Security-Policy |
| File paths | Attempts to leave `/media` give 404. The image resizer refuses other sites |
| Secrets in git | None in any commit. Only marked development defaults, which production refuses |
| Personal data in logs | Clean in the API, web and database |
| Dependencies | `npm audit` and `pip-audit`: no known vulnerabilities |
| Clean clone | Following only README.md, with other ports: images built in 63 seconds without Docker's layer cache, and the site answered 19 seconds after `up`. Base images were already on the computer. Uploads survived `down` and `up` in the first round |

### Compliance

I read all course, question, profile and legal text in the first round. Since then only one privacy sentence changed, about the alerts.

- No profit claims, win rates, calls, testimonials, invented credentials or "live trading" promises.
- The chart label, the footer risk notice and one risk notice in each course page's price panel are present.
- Six empty slots say "to be added" in words, and example hours are labelled. None could pass as real in a screenshot.
- No control suggests buying, enrolling, logging in, playing or chatting.
- The admin warns against profit claims but cannot stop Rajesh typing one.

## Tickets

| Ticket | Evidence | Can close |
|---|---|---|
| API-1 | Migration tests pass. `/health` gives 200 and 503, also with the real database stopped | Yes |
| API-2 | Contract, filter, draft and schema tests pass | Yes |
| API-3 | Field, honeypot, limit and log tests pass; the browser tests confirm stored rows. No data in logs (T6) | Yes |
| API-4 | Editing, photo, timetable and messages work (T1, T2, T3, T9). T11 is separate | Yes |
| API-5 | Order, filter, status and read-only tests pass | Yes |
| API-6 | Upload checks above; files survive `down` and `up` | Yes |
| API-7 | Seed tests pass; all text read | Yes |
| WEB-3 | Photo and timetable changes reach About; captions follow the flag | Yes |
| WEB-6 | Real submission, errors, 429, offline and 500 pass in four browsers | Yes |
| WEB-7 | Legal pages and 404 pass; missing and draft courses also work without JavaScript | Yes |
| INT-1 | Keyboard, touch, toggle, text version and reduced motion pass | Yes |
| INT-2 | Clock changes, midnight and text version pass | Yes |
| INT-3 | Filter, link, count, syllabus and form tests pass | Yes |

## Not checked

- **Real email.** No real provider, inbox, spam filter or login to a mail server. The reply address was read in the message, not used from a mail program.
- **Real phones, Safari and screen readers.** WebKit on Linux is close to Safari, not the same. It needed one borrowed system library, see `e2e/README.md`.
- **Removing entries through the admin in a browser.** The Python tests cover it; I only read the dialog.
- **HTTPS, a proxy and a public server.** Local speed says nothing about hosting or distance.
- **A computer with no Docker images at all.**
- **Axe, keyboard and contrast in the admin.** Only the public site was measured.
- **Legal and tax facts,** listed in `docs/content-to-verify.md`.
- **Market hours at the source.** Broker and press pages agree with 9:15 am to 3:30 pm. They also describe a closing auction after 3:30 for some shares since 7 December; the caption's "excluding special sessions" covers it.
