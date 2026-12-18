import type { Market } from "./companies";

/** Open, high, low, close */
export type Candle = readonly [open: number, high: number, low: number, close: number];

// Synthetic prices. The 24 days of each example, and the invented 44 days before them.
export const LEAD_DAYS = 44;
const INDIA_BEFORE: Candle[] = [
  [420, 425.5, 418, 424.5], [424.5, 429, 421.5, 426], [426, 430, 423.5, 427.5], [427.5, 428.5, 426, 428], [428, 429, 425.5, 426],
  [426, 430, 424.5, 428], [428, 430.5, 422, 424.5], [424.5, 425.5, 419.5, 422.5], [422.5, 423, 419.5, 420.5], [420.5, 427, 418, 424],
  [424, 425.5, 422, 423.5], [423.5, 426.5, 421.5, 425], [425, 427, 421.5, 423], [423, 425.5, 419.5, 421.5], [421.5, 423.5, 415.5, 416.5],
  [416.5, 418, 411.5, 413], [413, 415, 412, 414.5], [414.5, 417.5, 407.5, 410.5], [410.5, 413, 409, 409.5], [409.5, 412, 408, 410],
  [410, 415.5, 409, 412.5], [412.5, 416.5, 410, 413.5], [413.5, 414.5, 408, 411], [411, 412, 408, 409.5], [409.5, 412, 404, 406.5],
  [406.5, 408.5, 405.5, 406.5], [406.5, 411, 405.5, 410], [410, 415.5, 408.5, 413], [413, 415.5, 407.5, 409.5], [409.5, 412, 406.5, 409.5],
  [409.5, 412.5, 408, 411], [411, 411.5, 409.5, 411], [411, 417.5, 409, 415.5], [415.5, 417.5, 413.5, 416.5], [416.5, 419, 414, 416],
  [416, 417.5, 415.5, 417], [417, 417.5, 413.5, 414.5], [414.5, 416.5, 412, 413], [413, 419, 411, 418], [418, 421, 416.5, 419],
  [419, 424, 417.5, 422.5], [422.5, 424, 421.5, 423.5], [423.5, 426, 422, 423.5], [423.5, 426.5, 408, 409],
];
const INDIA: Candle[] = [
  [409, 411, 406.5, 407.5], [407.5, 409, 404.5, 405], [405, 407, 403.5, 406.5], [406.5, 411, 406, 410],
  [410, 413.5, 409, 412.5], [412.5, 413, 408, 408.5], [408.5, 409.5, 404, 405.5], [405.5, 409.5, 405, 409],
  [409, 412, 408, 411.5], [412, 415.5, 411, 414.5], [414.5, 417.5, 413.5, 416.5], [416.5, 417, 411.5, 412],
  [412, 414, 409, 410], [410, 411.5, 405.5, 406.5], [406, 406.5, 400.5, 401], [401, 403.5, 398.5, 399],
  [399, 402.5, 397.5, 401.5], [401.5, 402, 396, 396.5], [396.5, 398, 392.5, 393.5], [393.5, 397, 392.5, 396],
  [396, 396.5, 390, 390.5], [390.5, 391.5, 386, 387], [387, 391, 386.5, 390], [390, 391, 387, 388],
];
const US_BEFORE: Candle[] = [
  [170, 171, 168.5, 170], [170, 172.5, 169, 170.5], [170.5, 173, 168, 172], [172, 178, 170, 176], [176, 180.5, 175, 179],
  [179, 182.5, 177.5, 181], [181, 183.5, 176.5, 178], [178, 181.5, 176.5, 180.5], [180.5, 182.5, 178.5, 180.5], [180.5, 185, 178, 182.5],
  [182.5, 183.5, 180, 182.5], [182.5, 186.5, 182, 185], [185, 190.5, 183.5, 188], [188, 190, 186.5, 188.5], [188.5, 190.5, 185.5, 187.5],
  [187.5, 191.5, 186, 189], [189, 192.5, 187.5, 191.5], [191.5, 193, 189, 191], [191, 192, 190, 190.5], [190.5, 193, 185.5, 187.5],
  [187.5, 190, 184, 185.5], [185.5, 187.5, 184.5, 186.5], [186.5, 187, 181.5, 183.5], [183.5, 184.5, 181, 182.5], [182.5, 186, 181.5, 184],
  [184, 185, 178, 180], [180, 181, 177.5, 178.5], [178.5, 179, 176, 177], [177, 179.5, 173, 174.5], [174.5, 175.5, 170.5, 172],
  [172, 174.5, 170, 171.5], [171.5, 173, 169.5, 170.5], [170.5, 171, 167.5, 169], [169, 169.5, 165.5, 167], [167, 173, 166, 171],
  [171, 171.5, 168, 169.5], [169.5, 174, 168.5, 172.5], [172.5, 174.5, 170, 172], [172, 173, 168, 170], [170, 172, 167.5, 168],
  [168, 171.5, 166, 170], [170, 172, 167.5, 170.5], [170.5, 173, 168.5, 170.5], [170.5, 180, 169.5, 178],
];
const US: Candle[] = [
  [178, 179, 175.5, 176], [176, 177, 173.5, 174], [174, 175.5, 172.5, 175], [175, 175.5, 170.5, 171],
  [171, 172, 167.5, 168], [168, 169, 164.5, 165], [165, 167.5, 164, 167], [167, 167.5, 164, 164.5],
  [164.5, 166.5, 164, 166], [166, 168, 165.5, 167.5], [168, 170, 167, 169.5], [169.5, 170, 166.5, 167],
  [167, 168.5, 165, 168], [168, 171.5, 167.5, 171], [171, 173, 170, 172.5], [172.5, 173, 169.5, 170],
  [170, 173.5, 169.5, 173], [173, 176, 172.5, 175.5], [175.5, 176.5, 173.5, 174], [174, 178.5, 173.5, 177.5],
  [177.5, 179.5, 176.5, 179], [179, 179.5, 176, 176.5], [176.5, 178, 174, 174.5], [174.5, 176.5, 173.5, 176],
];

/** Bar heights for all 68 days, in thousandths of the chart's height */
const VOLUME: Record<Market, number[]> = {
  india: [
    66, 111, 77, 109, 51, 105, 67, 51, 51, 130, 115, 70, 66, 71, 91, 103, 94, 73, 63, 99, 63, 64, 54, 91,
    107, 52, 60, 128, 58, 58, 64, 43, 63, 75, 89, 47, 80, 113, 69, 73, 66, 54, 62, 113, 56, 55, 106, 87,
    64, 134, 73, 60, 58, 117, 77, 80, 53, 72, 67, 51, 89, 108, 57, 76, 108, 117, 66, 64,
  ],
  us: [
    48, 117, 80, 83, 93, 101, 75, 71, 65, 75, 48, 83, 107, 57, 105, 77, 74, 96, 111, 78, 65, 54, 75, 54,
    92, 110, 99, 113, 72, 68, 84, 60, 71, 86, 75, 87, 74, 53, 69, 68, 69, 110, 74, 78, 63, 77, 53, 96,
    77, 140, 68, 102, 68, 66, 96, 116, 68, 78, 83, 72, 75, 83, 68, 92, 66, 72, 68, 62,
  ],
};

export const EXAMPLES = {
  india: {
    name: "Tilvara Textiles",
    currency: "INR",
    candles: INDIA,
    axis: { min: 380, max: 436, step: 10 },
    account: 200_000,
    riskLimit: 2_000,
    entry: { day: 10, price: 412 },
    stop: { day: 9, price: 402, low: 388, high: 407 },
    target: null,
  },
  us: {
    name: "Quilmere Tools",
    currency: "USD",
    candles: US,
    axis: { min: 156, max: 196, step: 5 },
    account: 5_000,
    riskLimit: 50,
    entry: { day: 11, price: 168 },
    stop: { day: 10, price: 163, low: 158, high: 166 },
    target: 178,
  },
} as const;

export type Example = (typeof EXAMPLES)[Market];
export const DAYS = 24;

/** Where a price sits, as a percentage from the top of the chart */
export const priceTop = ({ min, max }: { min: number; max: number }, price: number) => ((max - price) / (max - min)) * 100;

export function gridPrices({ min, max, step }: Example["axis"]): number[] {
  const first = Math.ceil(min / step) * step;
  return Array.from({ length: Math.ceil((max - first) / step) }, (_, index) => first + index * step);
}

export const DAY_WIDTH = 10;
const one = (value: number) => Math.round(value * 10) / 10;

/** Days as path data: 10 units for a day, 1,000 from top to bottom. */
export function candlePaths(days: readonly Candle[], axis: { min: number; max: number }) {
  const y = (price: number) => one(((axis.max - price) / (axis.max - axis.min)) * 1000);
  const paths = { wicks: "", rising: "", falling: "" };
  days.forEach(([open, high, low, close], index) => {
    const left = index * DAY_WIDTH + 2;
    const top = y(Math.max(open, close));
    // A day that closed where it opened still needs a visible body.
    const bottom = one(Math.max(y(Math.min(open, close)), top + 3));
    paths.wicks += `M${left + 3} ${y(high)}V${top}M${left + 3} ${bottom}V${y(low)}`;
    paths[close >= open ? "rising" : "falling"] += `M${left} ${top}h6V${bottom}h-6z`;
  });
  return paths;
}

/** All 68 days of an example */
export function chartPaths(market: Market) {
  const { axis, candles } = EXAMPLES[market];
  const volume = VOLUME[market].map((height, index) => `M${index * DAY_WIDTH + 2} 1000v-${height}h6V1000z`).join("");
  const grid = gridPrices(axis).map((price) => `M0 ${one(priceTop(axis, price) * 10)}H${(LEAD_DAYS + DAYS) * DAY_WIDTH}`).join("");
  return { ...candlePaths([...(market === "india" ? INDIA_BEFORE : US_BEFORE), ...candles], axis), volume, grid };
}

/** How many shares the risk limit allows with this stop-loss. The account must also be able to pay for them. */
export const sharesFor = ({ riskLimit, account, entry }: Example, stop: number) =>
  Math.min(Math.floor(riskLimit / (entry.price - stop)), Math.floor(account / entry.price));

/** How the trade ended: at the stop-loss, at the planned exit, or still open on the last day. */
export function outcome(example: Example, stop: number): { day: number; price: number; by: "stop" | "target" | "end" } {
  const { candles, entry, target } = example;
  for (let day = entry.day; day <= DAYS; day++) {
    const [open, high, low] = candles[day - 1];
    if (low <= stop) return { day, price: Math.min(open, stop), by: "stop" };
    if (target !== null && high >= target) return { day, price: target, by: "target" };
  }
  return { day: DAYS, price: candles[DAYS - 1][3], by: "end" };
}
