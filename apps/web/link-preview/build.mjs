// Draws link-preview.png, the picture that WhatsApp and others show beside a link.
// Run this again after changing the headline, the palette or the fonts: node link-preview/build.mjs
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chartPaths } from "../lib/chart.ts";
import { HOME_HEADLINE } from "../lib/site.ts";

const web = join(import.meta.dirname, "..");
const tokens = readFileSync(join(web, "app/tokens.css"), "utf8");
const colour = (name) => tokens.match(new RegExp(`--color-${name}: (#\\w+)`))[1];
const [ink, turmeric, white] = ["ink", "turmeric", "white"].map(colour);
const candles = (market, line, filled) => {
  const { wicks, rising, falling } = chartPaths(market);
  return `<svg class="${market}" viewBox="0 60 680 860" preserveAspectRatio="none" stroke="${line}"><path d="${wicks}"/><path d="${rising}" fill="${filled}"/><path d="${falling}" fill="${line}"/></svg>`;
};

const font = pathToFileURL(join(web, "fonts/display.woff2"));
const page = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: d; src: url("${font}"); }
body { margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative; background: linear-gradient(90deg, ${turmeric} 50%, ${ink} 0); font: 800 92px/.92 d; letter-spacing: -0.035em; }
h1 { margin: 0; font: inherit; color: ${ink}; }
h1 span { position: absolute; top: 56px; left: 56px; width: 500px; }
h1 span + span { left: 656px; color: ${white}; }
svg { position: absolute; left: 0; bottom: 60px; width: 600px; height: 290px; }
svg.us { left: 600px; bottom: 110px; height: 240px; }
path { vector-effect: non-scaling-stroke; stroke-width: 2.5; }
p { position: absolute; right: 56px; bottom: 40px; margin: 0; font-size: 48px; line-height: 1; letter-spacing: -0.02em; color: ${turmeric}; }
</style><h1><span>${HOME_HEADLINE.india}</span> <span>${HOME_HEADLINE.us}</span></h1>
${candles("india", ink, turmeric)}${candles("us", white, ink)}
<p>EduFex</p>`;

const work = mkdtempSync(join(tmpdir(), "link-preview-"));
writeFileSync(join(work, "page.html"), page);
execFileSync("google-chrome", [
  "--headless=new", "--hide-scrollbars", "--allow-file-access-from-files", "--window-size=1200,630", "--virtual-time-budget=2000",
  `--user-data-dir=${join(work, "chrome")}`, `--screenshot=${join(import.meta.dirname, "link-preview.png")}`, join(work, "page.html"),
], { stdio: "ignore" });
