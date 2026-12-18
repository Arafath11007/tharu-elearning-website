// Final checks on home-v2.html. Run: node docs/redesign/tools/check.mjs
import { createRequire } from 'node:module';
const here = new URL('..', import.meta.url).pathname;
const load = createRequire(here + '../../e2e/');
const { chromium, firefox } = load('playwright');
const Axe = load('@axe-core/playwright').default;
const url = 'file://' + here + 'home-v2.html?';
const ok = (name, pass, extra = '') => console.log(pass ? 'PASS' : 'FAIL', name, pass ? '' : extra);
const sideways = (p) => p.evaluate(() => {
  const d = document.documentElement, w = d.clientWidth;
  const out = [...document.querySelectorAll('body *')].filter((e) => {
    const r = e.getBoundingClientRect();
    if (!r.width || r.right <= w + 1 || e.closest('.sr')) return false;
    for (let q = e; q; q = q.parentElement) if (/(clip|hidden|auto)/.test(getComputedStyle(q).overflowX)) return false;
    return true;
  }).map((e) => e.tagName + '.' + e.className);
  return d.scrollWidth > w || out.length ? JSON.stringify([d.scrollWidth - w, out.slice(0, 4)]) : '';
});

const browser = await chromium.launch({ channel: 'chromium' });
const open = async (query, options = {}) => {
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options })).newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/tradingview/i.test(m.location().url) && p.errors.push(m.text()));
  await p.goto(url + query);
  return p;
};

for (const width of [320, 390, 768, 1440, 1920]) for (const market of ['india', 'us']) {
  const p = await open(`market=${market}&chart=off`, { viewport: { width, height: 900 } });
  const r = await sideways(p);
  ok(`no sideways scroll, ${width}, ${market}`, !r && !p.errors.length, r + p.errors);
  await p.context().close();
}
for (const [market, width] of [['india', 1440], ['us', 1440], ['india', 390]]) {
  const p = await open(`market=${market}&chart=off`, { viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  const r = await new Axe({ page: p }).analyze();
  ok(`axe, ${market}, ${width}`, !r.violations.length, JSON.stringify(r.violations.map((v) => [v.id, v.nodes[0].target])));
  await p.context().close();
}
{
  const p = await open('market=india');
  await p.waitForSelector('.plot.ready', { timeout: 30000 });
  ok('embed draws', true);
  const cut = await p.evaluate(() => {
    const b = document.querySelector('.pick b'), was = b.textContent;
    const names = [...document.querySelectorAll('.op')].map((o) => o.dataset.n).filter((n) => { b.textContent = n; return b.scrollWidth > b.clientWidth; });
    b.textContent = was;
    return names.join();
  });
  ok('every company name fits at 1440', !cut, cut);
  await p.click('.pick');
  await p.keyboard.type('tata st');
  await p.keyboard.press('Enter');
  ok('keyboard choice', (await p.textContent('.pick b')) === 'Tata Steel');
  await p.focus('#stop');
  await p.keyboard.press('ArrowLeft');
  ok('slider by keyboard', (await p.textContent('#stopv')) === '₹401' && (await p.textContent('#shares')) === '181');
  await p.click('#go');
  ok('uncover', /Sold at ₹401 on day 15/.test(await p.textContent('#say')), await p.textContent('#say'));
  ok('no page errors', !p.errors.length, p.errors.join());
  await p.context().close();
}
{
  const p = await open('market=us', { javaScriptEnabled: false });
  ok('no JavaScript: chart, result and syllabus are there', await p.isVisible('.practice') && await p.isVisible('.prac .no') && await p.isVisible('#d0') && !(await p.isVisible('.pick')));
  await p.context().close();
}
await browser.close();

// A doubled browser default font size, which is what a visitor's text setting changes.
const big = await firefox.launch({ firefoxUserPrefs: { 'font.size.variable.x-western': 32 } });
for (const width of [320, 390, 768, 1440]) {
  const p = await big.newPage({ viewport: { width, height: 900 } });
  await p.goto(url + 'market=india&chart=off');
  const r = await sideways(p);
  ok(`200% text, ${width}`, !r, r);
  await p.close();
}
await big.close();
