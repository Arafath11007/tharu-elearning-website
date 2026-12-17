import { expect, it } from "vitest";
import { COMPANIES, matchesCompany, ticker } from "@/lib/companies";

const all = [...COMPANIES.india.list, ...COMPANIES.us.list];

it("lists companies in alphabetical order, so none looks like a pick", () => {
  for (const { list } of [COMPANIES.india, COMPANIES.us]) {
    const names = list.map(({ name }) => name);
    expect(names).toEqual(names.toSorted((a, b) => a.localeCompare(b, "en", { ignorePunctuation: true })));
  }
  expect(new Set(all.map(({ symbol }) => symbol)).size).toBe(all.length);
});

it("uses only exchanges that TradingView's free chart draws, and says how old each price is", () => {
  expect(COMPANIES.india.list.every(({ symbol }) => symbol.startsWith("BSE:"))).toBe(true);
  expect(COMPANIES.us.list.every(({ symbol }) => /^(NASDAQ|NYSE):/.test(symbol))).toBe(true);
  expect(COMPANIES.india.note).toBe("End-of-day prices");
  expect(COMPANIES.us.note).toBe("Prices delayed by about 15 minutes");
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
  expect(ticker(COMPANIES.us.list[0])).toBe("GOOGL");
});
