import { type Candle, DAY_WIDTH, candlePaths } from "@/lib/chart";
import { PLAIN_AXIS } from "@/lib/lines";

/** Invented candles from the left edge, with room for `days` of them. */
export function InventedLine({ line, days = line.length }: { line: Candle[]; days?: number }) {
  const { wicks, rising, falling } = candlePaths(line, PLAIN_AXIS);
  return (
    <svg className="candles" viewBox={`0 0 ${days * DAY_WIDTH} 1000`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path className="shape-wicks" d={wicks} /><path className="shape-rising" d={rising} /><path className="shape-falling" d={falling} />
    </svg>
  );
}
