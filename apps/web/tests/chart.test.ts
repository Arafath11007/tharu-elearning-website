import { describe, expect, it } from "vitest";
import { DAYS, EXAMPLES, LEAD_DAYS, chartPaths, gridPrices, outcome, priceTop, sharesFor } from "@/lib/chart";
import type { Market } from "@/lib/companies";

describe.each(Object.entries(EXAMPLES))("%s example", (market, example) => {
  const { candles, axis, stop, entry, riskLimit, account } = example;
  const places = Array.from({ length: stop.high - stop.low + 1 }, (_, index) => stop.low + index);

  it("has 24 candles that contain their open and close and stay inside the axis", () => {
    expect(candles).toHaveLength(DAYS);
    for (const [open, high, low, close] of candles) {
      expect(high).toBeGreaterThanOrEqual(Math.max(open, close));
      expect(low).toBeLessThanOrEqual(Math.min(open, close));
      expect(high).toBeLessThanOrEqual(axis.max);
      expect(low).toBeGreaterThanOrEqual(axis.min);
    }
  });

  it("enters at that day's open, the day after the stop-loss is set", () => {
    expect(candles[entry.day - 1][0]).toBe(entry.price);
    expect(entry.day).toBe(stop.day + 1);
  });

  it("never plans to lose more than the limit, 1% of the account, wherever the stop-loss is", () => {
    expect(riskLimit).toBe(account * 0.01);
    for (const place of places) {
      const shares = sharesFor(example, place);
      expect(shares).toBeGreaterThan(0);
      expect(shares * (entry.price - place)).toBeLessThanOrEqual(riskLimit);
      expect(shares * entry.price).toBeLessThanOrEqual(account);
    }
  });

  it("always ends at the stop-loss or the planned exit, at a price traded that day", () => {
    for (const place of places) {
      const end = outcome(example, place);
      const [, high, low] = candles[end.day - 1];
      expect(end.by).not.toBe("end");
      expect(end.price).toBeLessThanOrEqual(high);
      expect(end.price).toBeGreaterThanOrEqual(low);
      for (const [, , earlier] of candles.slice(entry.day - 1, end.day - 1)) expect(earlier).toBeGreaterThan(place);
    }
  });

  it("draws a wick, a body and a volume bar for all 68 days", () => {
    const { wicks, rising, falling, volume, grid } = chartPaths(market as Market);
    const count = (path: string) => path.split("z").length - 1;
    expect(wicks.split("M").length - 1).toBe(2 * (LEAD_DAYS + DAYS));
    expect(count(rising) + count(falling)).toBe(LEAD_DAYS + DAYS);
    expect(count(volume)).toBe(LEAD_DAYS + DAYS);
    expect(volume).not.toContain("undefined");
    expect(grid.split("M").length - 1).toBe(gridPrices(axis).length);
  });
});

it("loses exactly the planned amount in the India example, and ₹4,800 if held", () => {
  const example = EXAMPLES.india;
  const shares = sharesFor(example, example.stop.price);
  expect(shares).toBe(200);
  expect(outcome(example, example.stop.price)).toEqual({ day: 15, price: 402, by: "stop" });
  expect((example.entry.price - example.candles[DAYS - 1][3]) * shares).toBe(4800);
});

it("reaches the planned exit in the US example, unless the stop-loss is too close", () => {
  expect(outcome(EXAMPLES.us, 163)).toEqual({ day: 20, price: 178, by: "target" });
  expect(outcome(EXAMPLES.us, 166).by).toBe("stop");
});

it("places prices from the top of the chart", () => {
  const { axis } = EXAMPLES.india;
  expect(priceTop(axis, 436)).toBe(0);
  expect(priceTop(axis, 408)).toBe(50);
  expect(gridPrices(axis)).toEqual([380, 390, 400, 410, 420, 430]);
  expect(gridPrices(EXAMPLES.us.axis)).toEqual([160, 165, 170, 175, 180, 185, 190, 195]);
});
