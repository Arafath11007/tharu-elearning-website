// Checks the loader and scroll motion in home-v2.html. Run: node docs/redesign/tools/motion-check.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
const here = new URL('..', import.meta.url).pathname;
const { chromium } = createRequire(here + '../../e2e/')('playwright');
const base = 'file://' + here + 'home-v2.html', url = base + '?chart=off&market=india';
const ok = (name, pass, extra = '') => console.log(pass ? 'PASS' : 'FAIL', name, extra);
const b = await chromium.launch({ channel: 'chromium' });
const ctx = (o = {}) => b.newContext({ viewport: { width: 1440, height: 900 }, ...o });
const covered = (p) => p.evaluate(() => { const l = document.querySelector('.ld'), c = getComputedStyle(l); return c.display !== 'none' && c.visibility !== 'hidden' && +c.opacity > 0.01; });

{ // once per session, and gone in time
  const c = await ctx(), p = await c.newPage();
  await p.goto(url, { waitUntil: 'commit' }); await p.waitForSelector('.ld', { state: 'attached' });
  const t = await p.evaluate(() => new Promise((r) => { const s = performance.now(); (function f() { const l = document.querySelector('.ld'), v = getComputedStyle(l); if (v.display === 'none' || v.visibility === 'hidden') return r(Math.round(performance.now() - s)); requestAnimationFrame(f); })(); }));
  ok('loader plays, then clears', t > 600 && t < 1400, t + ' ms after it was first seen');
  await p.reload(); ok('not on the second page of the session', !(await covered(p))); await c.close();
}
{ // skippable
  const c = await ctx(), p = await c.newPage();
  await p.goto(url); await p.keyboard.press('Shift'); await p.waitForTimeout(220); ok('a key press skips it', !(await covered(p))); await c.close();
}
{ // page scripts fail: only the head scripts and CSS run
  const c = await ctx(), p = await c.newPage();
  const html = fs.readFileSync(here + 'home-v2.html', 'utf8').replace('const $=', 'throw new Error("test");const $=');
  await p.route('**/home-v2.html*', (r) => r.fulfill({ body: html, contentType: 'text/html' }));
  await p.goto(url); await p.waitForTimeout(1400); ok('a broken script cannot leave it up', !(await covered(p)));
  ok('and nothing on the page stays hidden', await p.evaluate(() => !document.documentElement.classList.contains('mo'))); await c.close();
}
for (const [name, o] of [['reduced motion', { reducedMotion: 'reduce' }], ['no JavaScript', { javaScriptEnabled: false }]]) {
  const c = await ctx(o), p = await c.newPage();
  await p.goto(url, { waitUntil: 'commit' }); await p.waitForSelector('footer', { state: 'attached' });
  ok(`${name}: no loader`, !(await p.isVisible('.ld')));
  for (const q of ['.less', '.hrs']) { await p.locator(q).evaluate((e) => e.scrollIntoView({ block: 'start', behavior: 'instant' })); await p.waitForTimeout(80); }
  ok(`${name}: drawings complete`, await p.locator('.less .wipe').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a === 0) && await p.locator('.half.n').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).isIdentity));
  await c.close();
}
for (const width of [1440, 390]) { // a slow phone: frames, layout shift and largest paint while loading and scrolling
  const c = await ctx({ viewport: { width, height: width === 390 ? 844 : 900 } }), p = await c.newPage();
  const cdp = await c.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.addInitScript(() => { window.cls = 0; window.lcp = 0; window.fr = []; let l = 0;
    new PerformanceObserver((x) => x.getEntries().forEach((e) => { if (!e.hadRecentInput) window.cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((x) => x.getEntries().forEach((e) => { window.lcp = Math.round(e.startTime); window.el = e.element?.tagName; })).observe({ type: 'largest-contentful-paint', buffered: true });
    requestAnimationFrame(function f(t) { if (l) window.fr.push(t - l); l = t; requestAnimationFrame(f); }); });
  await p.goto(url); await p.waitForTimeout(1500);
  const stat = () => p.evaluate(() => { const f = window.fr.splice(0).sort((a, b) => a - b); return { p95: Math.round(f[Math.floor(f.length * 0.95)]), worst: Math.round(f.at(-1)), late: f.filter((x) => x > 34).length, n: f.length }; });
  const load = await stat();
  for (let i = 0; i < 90; i++) { await p.mouse.wheel(0, 120); await p.waitForTimeout(16); }
  const scroll = await stat(), m = await p.evaluate(() => ({ cls: +window.cls.toFixed(4), lcp: window.lcp, el: window.el }));
  ok(`${width} at 4x CPU, scroll frames`, scroll.p95 <= 34, JSON.stringify(scroll)); console.log('     loading', JSON.stringify(load));
  ok(`${width} layout shift under 0.1`, m.cls < 0.1, JSON.stringify(m));
  await c.close();
}
await b.close();
