// Draws link-preview.png, the picture that WhatsApp and others show beside a link.
// The headline comes from the API. Run this again after changing it: node link-preview/build.mjs
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { EXAMPLES } from "../lib/chart.ts";

const web = join(import.meta.dirname, "..");
const { headline } = await (await fetch(`${process.env.API_URL ?? "http://localhost:8000"}/api/v1/profile`)).json();
const tokens = readFileSync(join(web, "app/tokens.css"), "utf8");
const colour = (name) => tokens.match(new RegExp(`--color-${name}: (#\\w+)`))[1];
const { candles, stop, entry, exit } = EXAMPLES.india;

// Candles every 45, so all 24 span the picture. Prices 418 to 385 fill the lower half.
const SLOT = 45;
const x = (day) => 60 + SLOT * (day - 0.5);
const y = (price) => 282 + ((418 - price) / (418 - 385)) * 258;
const drawn = candles.map(([open, high, low, close], index) => {
  const tone = colour(close >= open ? "gain" : "loss");
  const top = y(Math.max(open, close));
  return `<path d="M${x(index + 1)} ${y(high)}V${y(low)}" stroke="${tone}" stroke-width="2.5"/>
<rect x="${x(index + 1) - 14}" y="${top}" width="28" height="${y(Math.min(open, close)) - top}" fill="${close >= open ? colour("paper") : tone}" stroke="${tone}" stroke-width="2.5"/>`;
}).join("");

const font = pathToFileURL(join(web, "fonts/display.woff2"));
const page = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: d; src: url("${font}"); }
body { margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative; color: ${colour("ink")}; font-family: d; font-weight: 700; letter-spacing: -0.01em;
  background: linear-gradient(to right, ${colour("grid")} 1px, transparent 1px) 16px 0 / 24px 24px, linear-gradient(${colour("grid")} 1px, transparent 1px) 0 16px / 24px 24px, ${colour("paper")}; }
h1 { position: absolute; left: 64px; top: 64px; width: 900px; margin: 0; font-size: 88px; line-height: 84px; text-wrap: balance; }
svg { position: absolute; inset: 0; }
p { position: absolute; left: 64px; bottom: 32px; margin: 0; font-size: 44px; line-height: 44px; }
</style><h1>${headline.replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</h1><svg width="1200" height="630">
<rect x="${x(entry.day)}" y="${y(entry.price)}" width="${x(exit.day) - x(entry.day)}" height="${y(stop.price) - y(entry.price)}" fill="${colour("marigold-wash")}"/>
${drawn}
<path d="M${x(stop.day)} ${y(stop.price)}H${x(exit.day)}" stroke="${colour("cobalt")}" stroke-width="3"/>
</svg><p>EduFex</p>`;

const work = mkdtempSync(join(tmpdir(), "link-preview-"));
writeFileSync(join(work, "page.html"), page);
execFileSync("google-chrome", [
  "--headless=new", "--hide-scrollbars", "--allow-file-access-from-files", "--window-size=1200,630", "--virtual-time-budget=2000",
  `--user-data-dir=${join(work, "chrome")}`, `--screenshot=${join(import.meta.dirname, "link-preview.png")}`, join(work, "page.html"),
], { stdio: "ignore" });
