// Redraws the invented 44-day run-up of the India practice chart inside home-v2.html.
// The last 24 days are the real example from apps/web/lib/chart.ts and never change.
// Run: node docs/redesign/tools/practice-chart.mjs
import fs from 'node:fs';

const here = new URL('..', import.meta.url).pathname;
const page = here + 'home-v2.html';
const source = fs.readFileSync(here + '../../apps/web/lib/chart.ts', 'utf8');
const days = JSON.parse(source.match(/const INDIA: Candle\[\] = (\[[\s\S]*?\n\]);/)[1].replace(/,\s*\]$/, ']'));
const MIN = 380, MAX = 436, LEAD = 44;

const random = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const half = (v) => Math.round(v * 2) / 2;

function runUp() {
  const r = random(29), closes = [];
  let drift = 0;
  for (let i = 0; i <= LEAD; i++) {
    const t = i / LEAD;
    drift = drift * 0.7 + (r() - 0.5) * 7;
    closes.push(i === LEAD ? 409 : 418 + 7 * Math.sin(t * 7.2 + 0.6) - 3 * t + drift * Math.min(1, (LEAD - i) / 4));
  }
  return Array.from({ length: LEAD }, (_, i) => {
    const open = half(closes[i]), close = half(closes[i + 1]);
    const high = half(Math.max(open, close) + 0.5 + r() * 2.5);
    const low = half(Math.min(open, close) - 0.5 - r() * 2.5);
    return [open, high, low, close];
  });
}

const all = [...runUp(), ...days];
const r = random(7);
const volume = all.map(([o, , , c]) => 0.28 + 0.5 * r() ** 2 + Math.min(0.22, (Math.abs(c - o) / o) * 12));

function svg(lead) {
  const c = all.slice(LEAD - lead), v = volume.slice(LEAD - lead), f = (x) => +x.toFixed(1);
  const y = (p) => f(((MAX - p) / (MAX - MIN)) * 1000);
  let wick = '', up = '', down = '', vol = '', grid = '';
  c.forEach(([o, h, l, k], i) => {
    const x = i * 10 + 5, top = y(Math.max(o, k)), bottom = Math.max(y(Math.min(o, k)), top + 3);
    wick += `M${x} ${y(h)}V${top}M${x} ${f(bottom)}V${y(l)}`;
    const body = `M${x - 3} ${top}h6V${f(bottom)}h-6z`;
    if (k >= o) up += body; else down += body;
    vol += `M${x - 3} 1000v${-f(v[i] * 150)}h6V1000z`;
  });
  for (let p = 380; p < MAX; p += 10) grid += `M0 ${y(p)}H${c.length * 10}`;
  return `<svg class="cs" viewBox="0 0 ${c.length * 10} 1000" preserveAspectRatio="none" aria-hidden="true"><path class="g" d="${grid}"/><path class="v" d="${vol}"/><path class="w" d="${wick}"/><path class="u" d="${up}"/><path class="d" d="${down}"/></svg>`;
}

// Order in the page: first screen India 12 and 44, US, US, then practice India 8 and 44, US, US.
const leads = { 0: 12, 1: 44, 4: 8, 5: 44 };
let n = 0;
const html = fs.readFileSync(page, 'utf8').replace(/<svg class="cs" viewBox="0 0 (\d+) 1000"[\s\S]*?<\/svg>/g, (old, width) => {
  if (width === '240') return old;
  const lead = leads[n++];
  return lead === undefined ? old : svg(lead);
});
if (n !== 8) throw new Error(`Expected 8 practice charts, found ${n}`);
fs.writeFileSync(page, html);
const run = all.slice(0, LEAD);
console.log('run-up low', Math.min(...run.map((c) => c[2])), 'high', Math.max(...run.map((c) => c[1])));
