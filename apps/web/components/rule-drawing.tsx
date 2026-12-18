import type { Candle } from "@/lib/chart";
import { INDIA_RULE, US_RULE } from "@/lib/lines";
import { InventedLine } from "./invented-line";
import { percent } from "./candle-chart";

const DAYS = 30;

/** Two markets, one line at the same height. Both charts end in a loss on purpose. The quote below says the same in words. */
export function RuleDrawing() {
  return (
    <div className="rule-drawing" aria-hidden="true">
      <Half line={INDIA_RULE} name="India" ground="panel"><em>Where I will admit I was wrong</em></Half>
      <Half line={US_RULE} name="US" ground="panel on-ink-deep" />
    </div>
  );
}

function Half({ line, name, ground, children }: { line: Candle[]; name: string; ground: string; children?: React.ReactNode }) {
  return (
    <div className={ground}>
      <InventedLine line={line} days={DAYS} />
      <i />
      <div className="mark-end" style={{ left: percent(((line.length - 0.5) / DAYS) * 100), top: "72%" }} />
      <b>{name}</b>
      {children}
    </div>
  );
}
