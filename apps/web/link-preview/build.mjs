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
const { wicks, rising, falling } = chartPaths("india");
const ink = colour("ink");

const font = pathToFileURL(join(web, "fonts/display.woff2"));
const page = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: d; src: url("${font}"); }
body { margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative; background: ${colour("turmeric")}; color: ${ink}; font-family: d; font-weight: 800; letter-spacing: -0.035em; }
h1 { position: absolute; left: 60px; top: 52px; margin: 0; font-size: 136px; line-height: 118px; }
span { display: block; color: ${colour("turmeric-dim")}; }
svg { position: absolute; left: 0; bottom: 0; background: ${colour("white")}; }
path { vector-effect: non-scaling-stroke; stroke: ${ink}; stroke-width: 2.5; }
p { position: absolute; left: 60px; bottom: 32px; margin: 0; font-size: 52px; letter-spacing: -0.02em; }
</style><h1>${HOME_HEADLINE.india}<span>${HOME_HEADLINE.us}</span></h1>
<svg width="1200" height="294" viewBox="0 60 680 860" preserveAspectRatio="none"><path d="${wicks}"/><path d="${rising}" fill="${colour("white")}"/><path d="${falling}" fill="${ink}"/></svg>
<p>EduFex</p>`;

const work = mkdtempSync(join(tmpdir(), "link-preview-"));
writeFileSync(join(work, "page.html"), page);
execFileSync("google-chrome", [
  "--headless=new", "--hide-scrollbars", "--allow-file-access-from-files", "--window-size=1200,630", "--virtual-time-budget=2000",
  `--user-data-dir=${join(work, "chrome")}`, `--screenshot=${join(import.meta.dirname, "link-preview.png")}`, join(work, "page.html"),
], { stdio: "ignore" });
