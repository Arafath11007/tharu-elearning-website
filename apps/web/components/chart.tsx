import { type CSSProperties, useId } from "react";
import {
  type Example, type Frame, DAYS, FRAMES, dayX, gridPrices, markers, priceY,
} from "@/lib/chart";

type Props = {
  example: Example;
  day: number;
  /** Stop-loss, entry and exit marks. The lesson example leaves them out. */
  marks?: boolean;
};

const percent = (part: number, whole: number) => `${+((part / whole) * 100).toFixed(3)}%`;

/** Both sizes are rendered and a container query shows one, so nothing shifts. */
export function Chart(props: Props) {
  return (
    <div className="chart-box" aria-hidden="true">
      <ChartFrame {...props} frame={FRAMES.wide} name="wide" />
      <ChartFrame {...props} frame={FRAMES.narrow} name="narrow" />
    </div>
  );
}

function ChartFrame({ example, day, marks = true, frame, name }: Props & { frame: Frame; name: "wide" | "narrow" }) {
  const id = useId();
  const { axis, candles, stop, entry, exit, target } = example;
  const y = (price: number) => priceY(frame, axis, price);
  const x = (of: number) => dayX(frame, of);
  const bottom = frame.top + frame.plotHeight;
  const until = Math.min(day, exit.day);
  const steps = [stop.day, entry.day, exit.day];

  const lines = [
    { key: "stop", from: stop.day, price: stop.price, dash: undefined },
    { key: "entry", from: entry.day, price: entry.price, dash: "6 4" },
    ...(target === null ? [] : [{ key: "target", from: entry.day, price: target, dash: "2 4" }]),
  ].filter((line) => marks && until > line.from);

  return (
    <div className={`chart chart-${name}`}>
      <svg viewBox={`0 0 ${frame.width} ${frame.height}`} focusable="false">
        {gridPrices(axis).map((price) => (
          <line key={price} className="grid-line" x1={0} x2={frame.plotWidth} y1={y(price)} y2={y(price)} />
        ))}
        <line className="axis-line" x1={frame.plotWidth} x2={frame.plotWidth} y1={frame.top} y2={bottom} />

        {marks && until > entry.day ? (
          <rect
            className="risk late"
            x={x(entry.day)}
            width={x(until) - x(entry.day)}
            y={y(entry.price)}
            height={y(stop.price) - y(entry.price)}
          />
        ) : null}

        {candles.slice(0, day).map(([open, high, low, close], index) => {
          const top = y(Math.max(open, close));
          const height = Math.max(2, y(Math.min(open, close)) - top);
          const centre = x(index + 1);
          const rising = close >= open;
          const style = { "--i": index, transformOrigin: `${centre}px ${top + height / 2}px` } as CSSProperties;
          return (
            <g key={index} className={`candle ${rising ? "rising" : "falling"}`} style={style}>
              <line className="wick" x1={centre} x2={centre} y1={y(high)} y2={y(low)} />
              <rect className="body" x={centre - frame.body / 2} width={frame.body} y={top} height={height} />
            </g>
          );
        })}

        {lines.map((line) => {
          const length = x(until) - x(line.from);
          const at = { x1: x(line.from), x2: x(until), y1: y(line.price), y2: y(line.price) };
          return (
            <g key={line.key}>
              <mask id={`${id}${line.key}`} maskUnits="userSpaceOnUse" x={0} y={0} width={frame.width} height={frame.height}>
                <line {...at} className="reveal" stroke="white" strokeWidth={8} style={{ "--length": length } as CSSProperties} />
              </mask>
              <line {...at} className="note-line" strokeDasharray={line.dash} mask={`url(#${id}${line.key})`} />
            </g>
          );
        })}

        {marks ? markers(frame, example).map((at, index) =>
          day >= steps[index] ? (
            <g key={index} className="marker late">
              <circle cx={at.x} cy={at.y} r={frame.marker} />
              <text x={at.x} y={at.y}>{index + 1}</text>
            </g>
          ) : null,
        ) : null}
      </svg>

      {gridPrices(axis).map((price) => (
        <span
          key={price}
          className="chart-label chart-price"
          style={{ left: percent(frame.plotWidth, frame.width), top: percent(y(price), frame.height) }}
        >
          {price}
        </span>
      ))}
      <span className="chart-label" style={{ left: 0, top: percent(bottom + 4, frame.height) }}>Day 1</span>
      <span
        className="chart-label"
        style={{ right: percent(frame.width - frame.plotWidth, frame.width), top: percent(bottom + 4, frame.height) }}
      >
        Day {DAYS}
      </span>
      {marks && name === "wide" && day > entry.day ? (
        <span
          className="chart-label late text-ink"
          style={{ left: percent(x(entry.day), frame.width), top: percent(y(stop.price) + 6, frame.height) }}
        >
          {example.riskLabel}
        </span>
      ) : null}
    </div>
  );
}
