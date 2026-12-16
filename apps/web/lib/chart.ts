type Candle = readonly [open: number, high: number, low: number, close: number];

// Synthetic prices. docs/design.md section 6 explains how the numbers fit together.
const INDIA: Candle[] = [
  [409, 411, 406.5, 407.5], [407.5, 409, 404.5, 405], [405, 407, 403.5, 406.5], [406.5, 411, 406, 410],
  [410, 413.5, 409, 412.5], [412.5, 413, 408, 408.5], [408.5, 409.5, 404, 405.5], [405.5, 409.5, 405, 409],
  [409, 412, 408, 411.5], [412, 415.5, 411, 414.5], [414.5, 417.5, 413.5, 416.5], [416.5, 417, 411.5, 412],
  [412, 414, 409, 410], [410, 411.5, 405.5, 406.5], [406, 406.5, 400.5, 401], [401, 403.5, 398.5, 399],
  [399, 402.5, 397.5, 401.5], [401.5, 402, 396, 396.5], [396.5, 398, 392.5, 393.5], [393.5, 397, 392.5, 396],
  [396, 396.5, 390, 390.5], [390.5, 391.5, 386, 387], [387, 391, 386.5, 390], [390, 391, 387, 388],
];
const US: Candle[] = [
  [178, 179, 175.5, 176], [176, 177, 173.5, 174], [174, 175.5, 172.5, 175], [175, 175.5, 170.5, 171],
  [171, 172, 167.5, 168], [168, 169, 164.5, 165], [165, 167.5, 164, 167], [167, 167.5, 164, 164.5],
  [164.5, 166.5, 164, 166], [166, 168, 165.5, 167.5], [168, 170, 167, 169.5], [169.5, 170, 166.5, 167],
  [167, 168.5, 165, 168], [168, 171.5, 167.5, 171], [171, 173, 170, 172.5], [172.5, 173, 169.5, 170],
  [170, 173.5, 169.5, 173], [173, 176, 172.5, 175.5], [175.5, 176.5, 173.5, 174], [174, 178.5, 173.5, 177.5],
  [177.5, 179.5, 176.5, 179], [179, 179.5, 176, 176.5], [176.5, 178, 174, 174.5], [174.5, 176.5, 173.5, 176],
];

const BEFORE = "No order yet. First, find where the idea would be wrong.";

export const EXAMPLES = {
  india: {
    option: "India example",
    title: "A losing trade: Tilvara Textiles",
    symbol: "TILVARA",
    currency: "INR",
    candles: INDIA,
    axis: { min: 380, max: 420, step: 10 },
    account: 200_000,
    riskLimit: 2_000,
    shares: 200,
    stop: { day: 9, price: 402 },
    entry: { day: 10, price: 412 },
    exit: { day: 15, price: 402 },
    target: null,
    riskLabel: "Risk: ₹10 a share",
    before: BEFORE,
    notes: [
      "This comes first. Price turned up near ₹404 twice, so a fall to ₹402 would mean the idea is wrong. The stop-loss goes there.",
      "200 shares at ₹412. Each share risks ₹10, so the planned loss is at most ₹2,000: 1% of a ₹2,00,000 example account.",
      "Price fell to the stop-loss and the shares were sold at ₹402. The trade lost ₹2,000, the amount planned before the order.",
    ],
    after:
      "What limited the loss: the stop-loss and the number of shares, both chosen before buying. Held to day 24, the same shares would have lost ₹4,800.",
    sums: [
      ["Risk limit", "1% of ₹2,00,000 = ₹2,000"],
      ["Risk per share", "412 − 402 = ₹10"],
      ["Shares", "2,000 ÷ 10 = 200"],
      ["Position", "200 × 412 = ₹82,400"],
      ["Loss at the stop-loss", "200 × 10 = ₹2,000"],
    ],
  },
  us: {
    option: "US example",
    title: "A trade that reached its exit: Quilmere Tools",
    symbol: "QUILMR",
    currency: "USD",
    candles: US,
    axis: { min: 160, max: 180, step: 5 },
    account: 5_000,
    riskLimit: 50,
    shares: 10,
    stop: { day: 10, price: 163 },
    entry: { day: 11, price: 168 },
    exit: { day: 20, price: 178 },
    target: 178,
    riskLabel: "Risk: $5 a share",
    before: BEFORE,
    notes: [
      "This comes first. Price held at $164 three days in a row, so a fall to $163 would mean the idea is wrong. The stop-loss goes there.",
      "10 shares at $168. Each share risks $5, so the planned loss is at most $50: 1% of a $5,000 example account. The exit is also set now, at $178.",
      "Sold at $178, the price set on day 11. The plan decided this, not a feeling about how far it might go.",
    ],
    after:
      "Same method as the losing trade: stop-loss first, then size. This one worked and the next may not. One trade proves nothing.",
    sums: [
      ["Risk limit", "1% of $5,000 = $50"],
      ["Risk per share", "168 − 163 = $5"],
      ["Shares", "50 ÷ 5 = 10"],
      ["Position", "10 × 168 = $1,680"],
    ],
  },
} as const;

export type ExampleKey = keyof typeof EXAMPLES;
export type Example = (typeof EXAMPLES)[ExampleKey];
export const EVENT_NAMES = ["Stop-loss", "Entry", "Exit"] as const;
export const DAYS = 24;
export const SMALL_PRINT =
  "Synthetic prices. Charges and tax are left out. In a fast market a stop-loss can fill at a worse price than planned, and the loss can be larger.";

export const eventDays = (example: Example): number[] => [
  example.stop.day,
  example.entry.day,
  example.exit.day,
];

/** Index of the latest event reached by this day, or -1. */
export const latestEvent = (example: Example, day: number) =>
  eventDays(example).findLastIndex((eventDay) => eventDay <= day);

export const FRAMES = {
  wide: { width: 930, height: 424, plotWidth: 864, plotHeight: 384, top: 16, slot: 36, body: 22, marker: 11, lift: 18 },
  narrow: { width: 328, height: 280, plotWidth: 276, plotHeight: 240, top: 16, slot: 11.5, body: 7, marker: 9, lift: 14 },
} as const;
export type Frame = (typeof FRAMES)[keyof typeof FRAMES];

export const dayX = (frame: Frame, day: number) => frame.slot * (day - 0.5);

export const priceY = (frame: Frame, { min, max }: Example["axis"], price: number) =>
  frame.top + ((max - price) / (max - min)) * frame.plotHeight;

export function gridPrices({ min, max, step }: Example["axis"]): number[] {
  return Array.from({ length: (max - min) / step + 1 }, (_, i) => max - i * step);
}

/** Centres of the three numbered markers, in the order of events. */
export function markers(frame: Frame, example: Example) {
  const above = (day: number) =>
    priceY(frame, example.axis, example.candles[day - 1][1]) - frame.lift;
  return [
    { x: dayX(frame, example.stop.day), y: priceY(frame, example.axis, example.stop.price) },
    { x: dayX(frame, example.entry.day), y: above(example.entry.day) },
    { x: dayX(frame, example.exit.day), y: above(example.exit.day) },
  ];
}
