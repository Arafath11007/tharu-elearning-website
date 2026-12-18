"""The companies our own market chart has prices for, with their ISINs.

The symbols copy apps/web/lib/companies.ts, which the Home picker uses, and stay the
display key. tests/test_market.py fails when the two lists drift apart: add a company
there first. Source adapters map an exchange's own codes (BSE scrip code, NSE symbol)
through the ISIN, which survives renames.

None means the ISIN is not confirmed yet. Bajaj Finance and Kotak Mahindra Bank
changed or announced a change of face value in 2025, which gives a new ISIN; look
the current one up on bseindia.com before an adapter needs it.
"""

ISINS: dict[str, dict[str, str | None]] = {
    "india": {
        "BSE:ASIANPAINT": "INE021A01026",
        "BSE:AXISBANK": "INE238A01034",
        "BSE:BAJFINANCE": None,
        "BSE:BHARTIARTL": "INE397D01024",
        "BSE:HCLTECH": "INE860A01027",
        "BSE:HDFCBANK": "INE040A01034",
        "BSE:HINDUNILVR": "INE030A01027",
        "BSE:ICICIBANK": "INE090A01021",
        "BSE:INFY": "INE009A01021",
        "BSE:ITC": "INE154A01025",
        "BSE:KOTAKBANK": None,
        "BSE:LT": "INE018A01030",
        "BSE:M_M": "INE101A01026",
        "BSE:MARUTI": "INE585B01010",
        "BSE:NTPC": "INE733E01010",
        "BSE:RELIANCE": "INE002A01018",
        "BSE:SBIN": "INE062A01020",
        "BSE:SUNPHARMA": "INE044A01036",
        "BSE:TCS": "INE467B01029",
        "BSE:TATASTEEL": "INE081A01020",
        "BSE:TITAN": "INE280A01028",
        "BSE:WIPRO": "INE075A01022",
    },
    "us": {
        "NASDAQ:GOOGL": "US02079K3059",
        "NASDAQ:AMZN": "US0231351067",
        "NASDAQ:AAPL": "US0378331005",
        "NYSE:BAC": "US0605051046",
        "NYSE:KO": "US1912161007",
        "NASDAQ:COST": "US22160K1051",
        "NYSE:DIS": "US2546871060",
        "NYSE:XOM": "US30231G1022",
        "NYSE:JNJ": "US4781601046",
        "NYSE:JPM": "US46625H1005",
        "NYSE:MA": "US57636Q1040",
        "NYSE:MCD": "US5801351017",
        "NASDAQ:META": "US30303M1027",
        "NASDAQ:MSFT": "US5949181045",
        "NASDAQ:NFLX": "US64110L1061",
        "NYSE:NKE": "US6541061031",
        "NASDAQ:NVDA": "US67066G1040",
        "NYSE:PFE": "US7170811035",
        "NYSE:PG": "US7427181091",
        "NASDAQ:TSLA": "US88160R1014",
        "NYSE:V": "US92826C8394",
        "NASDAQ:WMT": "US9311421039",
    },
}

SYMBOLS: dict[str, frozenset[str]] = {market: frozenset(isins) for market, isins in ISINS.items()}
