import type { CSSProperties } from "react";

// Heights and offsets alternate around one level, and the columns settle in mixed order, so nothing looks like a rising market.
const HEIGHT = [0.1, 0.17, 0.07, 0.13, 0.19, 0.09, 0.15, 0.08, 0.18, 0.11, 0.16, 0.1];
const OFFSET = [1, -2, 2, -1, 1, -2, 2, -1, -1, 2, -2, 1];
const SETTLE = [3, 0, 4, 1, 5, 2, 4, 0, 3, 1, 5, 2];

/** Candles widen into the sky of the page. Once per browser session, in CSS alone: app/motion.css. */
export function Loader() {
  return (
    <div className="loader by-market" aria-hidden="true" suppressHydrationWarning>
      <s />
      {HEIGHT.map((height, index) => (
        <span key={index} style={{ "--i": index, "--s": SETTLE[index], "--h": height, "--y": `${OFFSET[index]}%` } as CSSProperties}><b /><i /></span>
      ))}
    </div>
  );
}
