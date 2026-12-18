"""The companies our own market chart has prices for.

A copy of the symbols in apps/web/lib/companies.ts, which the Home picker uses.
tests/test_market.py fails when the two lists drift apart. Add a company there first.
"""

SYMBOLS: dict[str, frozenset[str]] = {
    "india": frozenset(
        (
            "BSE:ASIANPAINT",
            "BSE:AXISBANK",
            "BSE:BAJFINANCE",
            "BSE:BHARTIARTL",
            "BSE:HCLTECH",
            "BSE:HDFCBANK",
            "BSE:HINDUNILVR",
            "BSE:ICICIBANK",
            "BSE:INFY",
            "BSE:ITC",
            "BSE:KOTAKBANK",
            "BSE:LT",
            "BSE:M_M",
            "BSE:MARUTI",
            "BSE:NTPC",
            "BSE:RELIANCE",
            "BSE:SBIN",
            "BSE:SUNPHARMA",
            "BSE:TCS",
            "BSE:TATASTEEL",
            "BSE:TITAN",
            "BSE:WIPRO",
        )
    ),
    "us": frozenset(
        (
            "NASDAQ:GOOGL",
            "NASDAQ:AMZN",
            "NASDAQ:AAPL",
            "NYSE:BAC",
            "NYSE:KO",
            "NASDAQ:COST",
            "NYSE:DIS",
            "NYSE:XOM",
            "NYSE:JNJ",
            "NYSE:JPM",
            "NYSE:MA",
            "NYSE:MCD",
            "NASDAQ:META",
            "NASDAQ:MSFT",
            "NASDAQ:NFLX",
            "NYSE:NKE",
            "NASDAQ:NVDA",
            "NYSE:PFE",
            "NYSE:PG",
            "NASDAQ:TSLA",
            "NYSE:V",
            "NASDAQ:WMT",
        )
    ),
}
