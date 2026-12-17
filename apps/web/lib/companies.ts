export type Market = "india" | "us";
export type Company = { symbol: string; name: string };

/**
 * The companies a visitor can open in the market chart, in alphabetical order. The first one opens.
 * TradingView's free chart has no NSE symbols, so the Indian ones are from the BSE.
 * Load a new symbol in the chart before adding it here.
 */
export const COMPANIES: Record<Market, { title: string; age: string; note: string; list: Company[] }> = {
  india: {
    title: "India, BSE",
    age: "End-of-day prices",
    note: "End-of-day prices",
    list: [
      { symbol: "BSE:ASIANPAINT", name: "Asian Paints" },
      { symbol: "BSE:AXISBANK", name: "Axis Bank" },
      { symbol: "BSE:BAJFINANCE", name: "Bajaj Finance" },
      { symbol: "BSE:BHARTIARTL", name: "Bharti Airtel" },
      { symbol: "BSE:HCLTECH", name: "HCL Technologies" },
      { symbol: "BSE:HDFCBANK", name: "HDFC Bank" },
      { symbol: "BSE:HINDUNILVR", name: "Hindustan Unilever" },
      { symbol: "BSE:ICICIBANK", name: "ICICI Bank" },
      { symbol: "BSE:INFY", name: "Infosys" },
      { symbol: "BSE:ITC", name: "ITC" },
      { symbol: "BSE:KOTAKBANK", name: "Kotak Mahindra Bank" },
      { symbol: "BSE:LT", name: "Larsen & Toubro" },
      { symbol: "BSE:M_M", name: "Mahindra & Mahindra" },
      { symbol: "BSE:MARUTI", name: "Maruti Suzuki" },
      { symbol: "BSE:NTPC", name: "NTPC" },
      { symbol: "BSE:RELIANCE", name: "Reliance Industries" },
      { symbol: "BSE:SBIN", name: "State Bank of India" },
      { symbol: "BSE:SUNPHARMA", name: "Sun Pharma" },
      { symbol: "BSE:TCS", name: "Tata Consultancy Services" },
      { symbol: "BSE:TATASTEEL", name: "Tata Steel" },
      { symbol: "BSE:TITAN", name: "Titan" },
      { symbol: "BSE:WIPRO", name: "Wipro" },
    ],
  },
  us: {
    title: "US, Nasdaq and NYSE",
    age: "Delayed about 15 minutes",
    note: "Prices delayed by about 15 minutes",
    list: [
      { symbol: "NASDAQ:GOOGL", name: "Alphabet" },
      { symbol: "NASDAQ:AMZN", name: "Amazon" },
      { symbol: "NASDAQ:AAPL", name: "Apple" },
      { symbol: "NYSE:BAC", name: "Bank of America" },
      { symbol: "NYSE:KO", name: "Coca-Cola" },
      { symbol: "NASDAQ:COST", name: "Costco" },
      { symbol: "NYSE:DIS", name: "Disney" },
      { symbol: "NYSE:XOM", name: "ExxonMobil" },
      { symbol: "NYSE:JNJ", name: "Johnson & Johnson" },
      { symbol: "NYSE:JPM", name: "JPMorgan Chase" },
      { symbol: "NYSE:MA", name: "Mastercard" },
      { symbol: "NYSE:MCD", name: "McDonald’s" },
      { symbol: "NASDAQ:META", name: "Meta" },
      { symbol: "NASDAQ:MSFT", name: "Microsoft" },
      { symbol: "NASDAQ:NFLX", name: "Netflix" },
      { symbol: "NYSE:NKE", name: "Nike" },
      { symbol: "NASDAQ:NVDA", name: "Nvidia" },
      { symbol: "NYSE:PFE", name: "Pfizer" },
      { symbol: "NYSE:PG", name: "Procter & Gamble" },
      { symbol: "NASDAQ:TSLA", name: "Tesla" },
      { symbol: "NYSE:V", name: "Visa" },
      { symbol: "NASDAQ:WMT", name: "Walmart" },
    ],
  },
};

/** "BSE:M_M" → "M&M" */
export const ticker = ({ symbol }: Company) => symbol.split(":")[1].replace("_", "&");

const words = (text: string) => ` ${text.toLowerCase().replace(/[’']/g, "")}`;

/** Any word of the name, or the ticker, starts with what was typed. */
export function matchesCompany(company: Company, typed: string): boolean {
  const start = words(typed.trim());
  return words(company.name).includes(start) || words(ticker(company)).includes(start);
}
