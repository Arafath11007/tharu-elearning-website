export type Market = "india" | "us";
/** `sample` companies are invented, with invented prices, for our own chart only. */
export type Company = { symbol: string; name: string; exchange: string; kind?: "sample" | "real" };

/** One market's companies, in the order the admin set. The first one opens. */
export type Companies = Record<Market, Company[]>;

/** Web copy for each market. The companies themselves come from `/api/v1/market/companies`, edited in the admin. */
export const MARKET_COPY: Record<Market, { label: string; age: string }> = {
  india: { label: "India", age: "End-of-day prices" },
  us: { label: "US", age: "Delayed about 15 minutes" },
};

/** "India, BSE", "US, Nasdaq and NYSE": the market and the exchanges its companies are on. */
export function groupTitle(market: Market, list: Company[]): string {
  const exchanges = [...new Set(list.map(({ exchange }) => exchange))];
  const named = exchanges.length > 1 ? `${exchanges.slice(0, -1).join(", ")} and ${exchanges.at(-1)}` : exchanges[0];
  return named ? `${MARKET_COPY[market].label}, ${named}` : MARKET_COPY[market].label;
}

/** Splits the API's list by market, keeping its order. */
export function byMarket(items: (Company & { market: Market })[]): Companies {
  const companies: Companies = { india: [], us: [] };
  for (const { market, ...company } of items) companies[market].push(company);
  return companies;
}

/** "BSE:M_M" → "M&M" */
export const ticker = ({ symbol }: Company) => symbol.split(":")[1].replace("_", "&");

const words = (text: string) => ` ${text.toLowerCase().replace(/[’']/g, "")}`;

/** Any word of the name, or the ticker, starts with what was typed. */
export function matchesCompany(company: Company, typed: string): boolean {
  const start = words(typed.trim());
  return words(company.name).includes(start) || words(ticker(company)).includes(start);
}
