import { expect, it } from "vitest";
import { byMarket, groupTitle, matchesCompany, ticker } from "@/lib/companies";
import { COMPANIES } from "./fixtures-companies";

const all = [...COMPANIES.india, ...COMPANIES.us];

it("splits the admin's list by market and keeps its order", () => {
  const split = byMarket([
    { market: "us", symbol: "NYSE:KO", name: "Coca-Cola", exchange: "NYSE" },
    { market: "india", symbol: "BSE:ITC", name: "ITC", exchange: "BSE" },
    { market: "us", symbol: "NASDAQ:AAPL", name: "Apple", exchange: "Nasdaq" },
  ]);
  expect(split.india.map(({ name }) => name)).toEqual(["ITC"]);
  expect(split.us.map(({ name }) => name)).toEqual(["Coca-Cola", "Apple"]);
  expect(byMarket([])).toEqual({ india: [], us: [] });
});

it("names each group by its market and its exchanges", () => {
  expect(groupTitle("india", COMPANIES.india)).toBe("India, BSE");
  expect(groupTitle("us", COMPANIES.us)).toBe("US, Nasdaq and NYSE");
  expect(groupTitle("us", [])).toBe("US");
});

it("finds a company by the start of any word, or by its ticker", () => {
  const find = (typed: string) => all.filter((company) => matchesCompany(company, typed)).map(({ name }) => name);
  expect(find("tata st")).toEqual(["Tata Steel"]);
  expect(find("BANK")).toContain("State Bank of India");
  expect(find("aapl")).toEqual(["Apple"]);
  expect(find("mcdonald's")).toEqual(["McDonald’s"]);
  expect(find("m&m")).toEqual(["Mahindra & Mahindra"]);
  expect(find("teel")).toEqual([]);
  expect(find("  ")).toHaveLength(all.length);
  expect(ticker(COMPANIES.us[0])).toBe("GOOGL");
});
