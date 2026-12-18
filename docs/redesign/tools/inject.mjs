// Puts motion.css, motion.js, the loader and the "How a course works" drawing into home-v2.html.
// Safe to run again. Run: node docs/redesign/tools/inject.mjs
import fs from 'node:fs';
const here = new URL('.', import.meta.url).pathname, page = here + '../home-v2.html';
let html = fs.readFileSync(page, 'utf8');
const read = (f) => fs.readFileSync(here + f, 'utf8');
const put = (name, body, before) => {
  const [a, b] = name.endsWith('-js') || name.endsWith('-css') ? [`/*${name}*/`, `/*/${name}*/`] : [`<!--${name}-->`, `<!--/${name}-->`];
  const i = html.indexOf(a), j = html.indexOf(b);
  if (i >= 0) html = html.slice(0, i) + a + body + b + html.slice(j + b.length);
  else {
    const k = html.indexOf(before);
    if (k < 0) throw new Error('No place for ' + name);
    html = html.slice(0, k) + a + body + b + '\n' + html.slice(k);
  }
};

// Loader: heights and offsets alternate around one level, so no direction is suggested.
export const H = [0.1, 0.17, 0.07, 0.13, 0.19, 0.09, 0.15, 0.08, 0.18, 0.11, 0.16, 0.1];
export const Y = [1, -2, 2, -1, 1, -2, 2, -1, -1, 2, -2, 1];
// Order in which columns settle: mixed, so the moving edge never leans up or down.
export const S = [3, 0, 4, 1, 5, 2, 4, 0, 3, 1, 5, 2];
export const loader = `<div class="ld" aria-hidden="true"><s></s>${H.map((h, i) => `<b style="--i:${i};--h:${h};--y:${Y[i]}%"></b><i style="--i:${i};--s:${S[i]};--h:${h};--y:${Y[i]}%"></i>`).join('')}</div>`;
const height = `<script>(()=>{const l=document.querySelector('.ld'),s=document.querySelector('.sky');if(!l||!s)return;const m=()=>l.style.setProperty('--k',Math.min(1,s.getBoundingClientRect().bottom/innerHeight).toFixed(4));m();document.fonts&&document.fonts.ready.then(m)})()</script>`;
const first = `<script>(()=>{const r=document.documentElement,q=new URLSearchParams(location.search).get('loader');let s=1;try{s=sessionStorage.getItem('edufex-seen');sessionStorage.setItem('edufex-seen','1')}catch{}if(q!=='off'&&(q==='on'||!s)&&!location.hash)r.classList.add('first')})()</script>`;

// One invented price line for the four steps. Prices mean nothing, so no axis is drawn.
const N = 84, MIN = 30, MAX = 84;
const path = [[0, 66], [0.1, 73], [0.2, 64], [0.28, 69], [0.36, 58], [0.43, 54], [0.5, 56], [0.58, 46], [0.64, 41], [0.7, 45], [0.78, 56], [0.86, 60], [0.93, 55], [1, 58]];
const at = (t) => { const i = Math.max(1, path.findIndex(([x]) => x >= t)), [x0, a] = path[i - 1], [x1, b] = path[i], k = (t - x0) / (x1 - x0); return a + (b - a) * (k * k * (3 - 2 * k)); };
let s = 41; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
let w = 0; const close = Array.from({ length: N + 1 }, (_, i) => { w = w * 0.6 + (r() - 0.5) * 5.5; return at(i / N) + w; });
const C = close.slice(0, N).map((o, i) => { const c = close[i + 1]; return [o, Math.max(o, c) + r() * 2 + 0.4, Math.min(o, c) - r() * 2 - 0.4, c]; });
const f = (x) => +x.toFixed(1), scale = (hi, lo) => (p) => f(((hi - p) / (hi - lo)) * 1000), y = scale(MAX, MIN);
// On phones each slice uses its own price range, so the candles fill it.
const fit = (a, b) => { const d = C.slice(a, b), hi = Math.max(...d.map((c) => c[1])), lo = Math.min(...d.map((c) => c[2])), m = (hi - lo) * 0.14; return scale(hi + m, lo - m); };
const COVER = [40, 48], STOP = 48, from = 31;
const hit = C.findIndex((c, i) => i >= COVER[1] && c[2] <= STOP);
function draw(a, b, parts, y = scale(MAX, MIN), floor = 1000) {
  let wick = '', up = '', down = '';
  for (let i = a; i < b; i++) {
    if (parts.cover && i >= COVER[0] && i < COVER[1]) continue;
    const [o, h, l, c] = C[i], x = (i - a) * 10 + 5, top = y(Math.max(o, c)), bot = Math.max(y(Math.min(o, c)), top + 4);
    wick += `M${x} ${y(h)}V${top}M${x} ${f(bot)}V${y(l)}`;
    const d = `M${x - 3} ${top}h6V${f(bot)}h-6z`; if (c >= o) up += d; else down += d;
  }
  const X = (i) => (i - a) * 10;
  const cov = parts.cover ? `<path class="cov" d="M${X(COVER[0])} 0H${X(COVER[1])}V${floor}H${X(COVER[0])}z"/>` : '';
  const stp = parts.stop ? `<path class="stp" d="M${X(Math.max(a, from))} ${y(STOP)}H${X(Math.min(b, hit + 1))}"/>` : '';
  return `<svg class="cs" viewBox="0 0 ${(b - a) * 10} 1000" preserveAspectRatio="none" aria-hidden="true">${cov}<path class="w" d="${wick}"/><path class="u" d="${up}"/><path class="d" d="${down}"/>${stp}</svg>`;
}
const dot = (a, b, y = scale(MAX, MIN)) => `<i class="dt" style="left:${f(((hit + 0.5 - a) / (b - a)) * 100)}%;top:${y(STOP) / 10}%"></i>`;
const qAt = 73, qm = (a, b, y = scale(MAX, MIN)) => `<i class="qm" style="left:${f(((qAt + 0.5 - a) / (b - a)) * 100)}%;top:${y(C[qAt][3]) / 10}%"></i>`;
const steps = JSON.parse(fs.readFileSync(here + '../../../apps/api/app/seed/profile.json', 'utf8')).class_steps;
steps[1].body = 'In the chart exercises, the later days are hidden. Choose a stop-loss and work out the number of shares before you look.'; // copy-v2.md, section 2
const esc = (t) => t.replace(/&/g, '&amp;').replace(/'/g, '’');
// [left, width, slice] as days. Each text hangs below the lowest price above it.
const place = [[0, 20, [0, 24]], [26, 20, [26, 50]], [48, 17, [46, 66]], [67, 17, [64, 84]]];
const PX = 384, TOP = PX - 208; // chart height and how far the list is pulled up over it
const items = steps.map((p, i) => {
  const [x, wd, [a, b]] = place[i] || place[3], low = Math.min(...C.slice(x, x + wd).map((c) => c[2])), t = Math.round((y(low) / 1000) * PX - TOP + 64);
  const z = fit(a, b), inner = [draw(a, b, {}, z), draw(a, b, { cover: 1, stop: 1 }, z), draw(a, b, { stop: 1 }, z) + dot(a, b, z), draw(a, b, {}, z) + qm(a, b, z)][i] || '';
  return `<li style="--x:${f((x / N) * 100)}%;--w:${f((wd / N) * 100)}%;--y:${t}px;--l:-44px;--q:${i}"><div class="slice" aria-hidden="true">${inner}</div><h3 class="h3">${esc(p.title)}</h3><p>${esc(p.body)}</p></li>`;
});
const lesson = `<section class="wrap sec less"><h2>How a course works</h2><div class="lc" aria-hidden="true">${draw(0, N, { cover: 1, stop: 1 }, y, 790)}${dot(0, N)}${qm(0, N)}<i class="wipe"></i></div><ol>${items.join('')}</ol></section>`;

// First run only: take the old four-column section out.
html = html.replace(/<section class="wrap sec"><h2>How a course works<\/h2>[\s\S]*?<\/section>\n*/, '');
put('first', first, '<meta name="description"');
put('motion-css', '\n' + read('motion.css'), '</style></head>');
put('loader', loader, '<a class="skip btn"');
put('loader-height', height, '<section class="wrap sec who"');
put('lesson', lesson, '<section class="crs sec"');
put('motion-js', '\n' + read('motion.js'), '</script>\n</body>');
fs.writeFileSync(page, html);
console.log('ok', (html.length / 1024).toFixed(0) + ' KB', 'stop hit on day', hit);
