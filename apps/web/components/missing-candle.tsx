// [open, high, low, close] as distances from the top, in graph cells of 24. The fifth is the gap.
const CANDLES = [
  [7, 5.5, 8, 6], [6, 4.5, 7, 5], [5, 4, 6.5, 6], [6, 3.5, 6.5, 4], [4, 2.5, 6, 5], [5, 3.5, 6, 4], [4, 2, 4.5, 2.5], [2.5, 1.5, 4, 3.5],
];
const CELL = 24;

export function MissingCandle() {
  return (
    <svg className="h-auto w-full max-w-[384px] overflow-visible" viewBox="0 0 384 216" aria-hidden="true" focusable="false">
      {CANDLES.map(([open, high, low, close], index) => {
        const x = (index * 2 + 1) * CELL;
        const body = { x: x - 11, width: 22, y: Math.min(open, close) * CELL, height: Math.abs(open - close) * CELL };
        if (index === 4) {
          return <rect key={index} x={x - 18} y={high * CELL - 12} width={36} height={(low - high) * CELL + 24} className="fill-paper stroke-marigold" strokeWidth={3} />;
        }
        const rising = close < open;
        return (
          <g key={index} className={rising ? "stroke-gain" : "stroke-loss"} strokeWidth={1.5}>
            <line x1={x} x2={x} y1={high * CELL} y2={low * CELL} />
            <rect {...body} className={rising ? "fill-paper" : "fill-loss"} />
          </g>
        );
      })}
    </svg>
  );
}
