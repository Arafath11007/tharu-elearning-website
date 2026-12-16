import { describe, expect, it } from "vitest";
import { DAYS, EXAMPLES, FRAMES, dayX, gridPrices, latestEvent, markers, priceY } from "@/lib/chart";

describe.each(Object.entries(EXAMPLES))("%s example", (_, example) => {
  const { candles, axis, stop, entry, exit } = example;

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

  it("does not touch the stop-loss before the exit day", () => {
    for (const [, , low] of candles.slice(entry.day - 1, exit.day - 1)) {
      expect(low).toBeGreaterThan(stop.price);
    }
  });

  it("exits at a price inside the exit day's candle", () => {
    const [, high, low] = candles[exit.day - 1];
    expect(exit.price).toBeLessThanOrEqual(high);
    expect(exit.price).toBeGreaterThanOrEqual(low);
  });

  it("works out a whole number of shares from the 1% limit", () => {
    expect(example.riskLimit).toBe(example.account * 0.01);
    expect(example.riskLimit / (entry.price - stop.price)).toBe(example.shares);
  });

  it("names the latest event reached", () => {
    expect(latestEvent(example, stop.day - 1)).toBe(-1);
    expect(latestEvent(example, stop.day)).toBe(0);
    expect(latestEvent(example, entry.day)).toBe(1);
    expect(latestEvent(example, DAYS)).toBe(2);
  });
});

it("loses exactly the planned amount in the India example, and ₹4,800 if held", () => {
  const { entry, exit, shares, riskLimit, candles } = EXAMPLES.india;
  expect((entry.price - exit.price) * shares).toBe(riskLimit);
  expect((entry.price - candles[DAYS - 1][3]) * shares).toBe(4800);
});

it("places candles, prices and markers as the design specifies", () => {
  const { wide, narrow } = FRAMES;
  expect(dayX(wide, 1)).toBe(18);
  expect(dayX(wide, DAYS)).toBe(846);
  expect(dayX(narrow, DAYS)).toBe(270.25);
  expect(gridPrices(EXAMPLES.india.axis).map((p) => priceY(wide, EXAMPLES.india.axis, p))).toEqual([
    16, 112, 208, 304, 400,
  ]);
  const [stop, entry] = markers(wide, EXAMPLES.india);
  expect(stop.y).toBe(priceY(wide, EXAMPLES.india.axis, 402));
  expect(entry.y).toBe(priceY(wide, EXAMPLES.india.axis, 415.5) - 18);
});
