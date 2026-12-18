# Market chart: data sources

Owner: `trading-expert`. Read on 18 December 2026. Not legal advice: every "yes" below still needs a written answer from the provider before production shows the chart (brief section 14).

The question is narrow: can a **commercial site that sells courses** show daily OHLCV bars (at least 31 days old) for NSE, BSE, NYSE and Nasdaq stocks to the public?

## Three separate questions

1. **Data licence**: what the provider lets us do. This document.
2. **Regulator**: SEBI's circular of 8 May 2026. See the SEBI note at the end.
3. **Our own rules**: no calls, no profit claims, no future-price talk (`CLAUDE.md`, brief section 12).

## Ranked table

| Rank | Source | Commercial public display | NSE | BSE | NYSE | Nasdaq | Adjusted | History | Fetch | Limits | Cost | Reliability |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Massive (formerly Polygon), Business plan | Paid tier (display allowed, no feeds) | No | No | Yes | Yes | Yes (flag) | 20+ yrs on higher tiers | REST API, flat files | Per plan | Paid; business pricing on request | High |
| 2 | NSE Data & Analytics licence (bhavcopy) | Paid tier (licence from NSE Data) | Yes | No | No | No | No, raw; we apply corporate actions | Decades | Daily file | n/a | Paid; price on request | Source of truth |
| 3 | BSE market data products (bhavcopy) | Paid tier (BSE India; Deutsche Börse outside India) | No | Yes | No | No | No, raw | Decades | Daily file | n/a | Paid; pricing sheet | Source of truth |
| 4 | Financial Modeling Prep, Enterprise | Paid tier ("Display and Redistribution") | Some | Some | Yes | Yes | Yes | 30+ yrs | REST API | Per plan | Paid; on request | Good |
| 5 | Twelve Data + Redistribution add-on | Paid tier (add-on or written agreement) | Yes | Yes | Yes | Yes | Yes | Decades | REST API | Per plan | Paid; on request | Good |
| 6 | EODHD, Commercial/B2B plan | Paid tier (terms unclear on website display) | Yes | Yes | Yes | Yes | Yes | 30+ yrs | REST API, bulk | Per plan | Paid | Good |
| 7 | Tiingo, redistribution product | Paid tier; free and Power plans are internal only | No | No | Yes | Yes | Yes | 30+ yrs | REST API | 50/hr free | Paid | Good |
| 8 | Alpha Vantage, premium by agreement | Paid tier by written agreement only | Partial | Partial | Yes | Yes | Yes | 20+ yrs | REST API | Low free quota | Paid | Fair |
| 9 | SEC EDGAR | Yes, but **no prices** | - | - | - | - | - | - | API | 10 req/s | Free | High |
| 10 | Nasdaq Data Link | Unclear, per dataset; free sets are mostly not equities | No | No | Paid sets | Paid sets | Varies | Varies | API | Per set | Free / paid | High |
| 11 | Stooq | Unclear; third parties label it non-commercial | Partial | No | Yes | Yes | Yes | Decades | CSV download | Low daily quota | Free | Fair, no SLA |
| 12 | Yahoo Finance | No | Yes | Yes | Yes | Yes | Yes | Decades | Unofficial | Unofficial | Free | Breaks often |

No free source we found allows public display on a commercial site. "Open data" for exchange files means free to download, not free to republish.

## Sources

### Massive (formerly Polygon)
- Terms: https://massive.com/terms and https://massive.com/legal/businesses-terms-of-service (read 18 Dec 2026).
- Clause 2.2(b): customer may "display it to Authorized Users or Edge Users within products, services, applications, and websites owned or licensed by Customer." Clause 6.1(d): no display that "gives anyone access to the Information as a data feed, file, or other systematic or machine-readable delivery." Clause 6.1(g): show "the attribution, delay label, or other notice that the applicable Third-Party Provider requires."
- Individual-use plans are "personal, individual, and non-business use". We need a Business plan.
- Risk: exchange (third-party) fees pass through (clause 7.1). Ask whether 31-day-old EOD bars to anonymous visitors count as Edge Users and carry any exchange fee. US only.

### NSE bhavcopy (NSE Data & Analytics)
- Pages: https://www.nseindia.com/static/nse-terms-of-use (our fetch was redirected to www.nseindia.in, so confirm the clause on nseindia.com in a browser; **read 18 Dec 2026**), https://www.nseindia.com/market-data/nse-data-policy, NSE Data Sharing & Usage Policy PDF on nsearchives.nseindia.com (policy pages still from search extracts).
- Website terms, quoted: "any information or content or data on the Website / Mobile Application shall not be copied, modified, reverse engineer, reproduced, uploaded, transmitted, posted, stored ..., disseminated, distributed, displayed, ... published, ... sold, marketed, licensed ... in any form, without prior written permission of NSE." So bhavcopy downloaded from the website may not be displayed on our site without NSE's written permission. This confirms rank 2 as "paid tier / written licence only".
- Found: website terms bar scraping and unauthorised use; the data policy prices "market data accessed for commercial purposes" through NSE Data; the free research tier excludes commercial use; the historical-data undertaking says data "will not be used for commercial purposes".
- Raw prices: we must apply splits, bonuses and dividends ourselves from NSE corporate action files. Time zone `Asia/Kolkata`, currency INR, NSE holiday list.

### BSE bhavcopy
- Pages: https://bseindia.com/static/about/Terms_condition.htm, BSE disclaimer, https://www.bseindia.com/market_data_products.html?flag=eod, Information Products Pricing Sheet (Oct 2024). Re-tried 18 Dec 2026: the terms page now returns 200 but its text loads by script, so the clause still could not be quoted; extracts via search.
- Found: disclaimer says rights in the information vest with BSE; EOD data is sold as a product under the pricing sheet; outside India, Deutsche Börse handles sales.
- Raw prices, same corporate-action work as NSE. Some legacy bhavcopy formats were discontinued on 8 July 2024; use the current format.

### Financial Modeling Prep
- Terms: https://site.financialmodelingprep.com/terms-of-service (403 on fetch again on 18 Dec 2026; extracts via search, ToS dated 1 Aug 2023).
- Found: default licence is personal, non-commercial; no distributing or publicly displaying "without FMP's prior written approval"; an Enterprise plan lists "Display and Redistribution".
- Indian coverage must be confirmed per symbol.

### Twelve Data
- Terms: https://twelvedata.com/terms (read 18 Dec 2026).
- Clause 2.3(l): no "Use Free Tier data for commercial purposes". Clause 2.2(e): "Redistribute or provide external display of Data only if and as expressly authorized" (Redistribution Rights Add-On or separate agreement). Clause 2.4: "Certain Subscription Tiers or Data Add-ons may permit limited redistribution or external display of Data".
- Only single paid vendor that covers all four exchanges with a written display path. Good India fallback.

### EODHD
- Terms: https://eodhd.com/financial-apis/terms-conditions (read 18 Dec 2026).
- Non-professional users may not engage in "Selling, reselling, retransmitting, redistributing, displaying, or granting access to the Information". Anyone using the data for a business is a Professional User. The page does not say which plan allows public website display; it points to sales.

### Tiingo
- Pricing and licence: https://www.tiingo.com/about/pricing (read 18 Dec 2026). The terms URL we tried returned 404.
- Free and Power plans are "Internal Use Only": "you may not display or share the data with another person or organization." Redistribution is a separate paid product. No Indian stocks found.

### Alpha Vantage
- Terms: https://www.alphavantage.co/terms_of_service/ (PDF, read 18 Dec 2026).
- Clause 2(a): licence is "for personal, non-commercial use, unless you and Alpha Vantage have agreed otherwise in writing". Commercial use includes any "commercial activity that allows individuals or entities other than User to access information directly or indirectly". Contact for commercial terms.

### SEC EDGAR
- Policy: https://www.sec.gov/privacy (read 18 Dec 2026): "Information presented on sec.gov is considered public information and may be copied or further distributed"; "no more than 10 requests per second".
- No stock prices. Useful only for split dates and company facts, not for the chart.

### Nasdaq Data Link
- https://data.nasdaq.com terms page returned 404. Docs say terms are set per dataset by the publisher; free sets are mostly macro data. US equity EOD sets (for example Sharadar) are paid and licensed per use. Unclear until we pick a dataset and read its licence.

### Stooq
- No terms page found on stooq.com (pages rendered empty to our fetch). Third-party catalogues list it as "Free (non-commercial use)". Unclear; treat as no.

### Yahoo Finance
- API terms: https://legal.yahoo.com/us/en/yahoo/terms/product-atos/apiforydn/index.html (read 18 Dec 2026). Clause 1(g)(4) forbids using the APIs to "derive income from the use or provision of the Yahoo APIs, whether for direct commercial or monetary gain or otherwise". There is no official prices API; libraries such as yfinance scrape it. No.

## Recommendation

- **US (NYSE, Nasdaq): Massive Business plan.** Its terms already allow display inside our website and forbid only feeds and files, which fits a chart. Confirm the exchange fee position for 31-day-old EOD bars first.
- **India (NSE, BSE): a licence from NSE Data & Analytics, plus BSE only if Rajesh needs BSE-only stocks.** The brief asks for exchange files, and the exchange is the cleanest licensor. If the exchange price is too high or slow, use **Twelve Data with the Redistribution add-on** for India (and it could then cover the US too, giving one vendor).
- Until a written answer arrives, production keeps our chart off (brief section 14). For client presentations, use clearly labelled sample data, not real bars.
- Data-quality work either way: adjusted vs raw (exchange files are raw), holidays per exchange, symbol changes, INR vs USD, `Asia/Kolkata` vs `America/New_York`.

Market-correctness review of the module code: [review.md](review.md).

## Needs a written answer

| Provider | Question |
|---|---|
| NSE Data & Analytics | Licence and fee to show daily OHLCV, at least 31 days old, for chosen NSE stocks on a public education site that sells courses. Attribution wording. |
| BSE (India) | Same question for BSE EOD data. |
| Massive | Do anonymous website visitors count as Edge Users under 2.2(b)? Any exchange fee for EOD data older than 31 days? Required delay label or attribution? |
| Twelve Data | Price of the Redistribution add-on for public display of EOD charts, NSE and BSE included. |
| FMP, EODHD | Which plan allows public display on a commercial website, and at what price. |

## SEBI note (separate from licensing)

SEBI's circular of 8 May 2026 restricts education sites from using prices from the last 30 days. Showing bars at least 31 days old addresses **that** rule only. It does not give us any right to the data itself: the provider's licence still decides whether we may display it. Our own rules still apply too: no buy or sell calls, no profit claims, no hint of a future price. Have a lawyer confirm the reading of the circular before launch.
