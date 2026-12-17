// Visual quality gate on the running site. Run: node docs/redesign/tools/gate.mjs "shots widths loader motion use" OUTDIR
// Enquiries are answered inside the browser, so nothing reaches the API.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const here = new URL('..', import.meta.url).pathname;
const load = createRequire(here + '../../e2e/');
const { chromium } = load('playwright'), Axe = load('@axe-core/playwright').default;
const what = process.argv[2] || 'widths', out = (process.argv[3] || '/tmp/claude-1001/gate') + '/';
fs.mkdirSync(out, { recursive: true });
const S = 'http://localhost:3000', C = '/courses/';
const pages = { home: '/?market=india', night: '/?market=us', about: '/about', courses: '/courses', coursesus: '/courses?market=us&hours=2', cin: C + 'market-foundations', cboth: C + 'reading-price-action', crisk: C + 'risk-and-position-sizing', cus: C + 'us-stocks-from-india', contact: '/contact', privacy: '/privacy', disclaimer: '/disclaimer', terms: '/terms', refunds: '/refunds', missing: '/nope' };
const H = { 320: 640, 390: 844, 768: 1024, 1024: 768, 1440: 900, 1920: 1080 };
const log = (...a) => console.log(...a);
const browser = await chromium.launch({ channel: 'chromium' });
async function open(width, path, { tv = false, seen = true, reply = 201, ...o } = {}) {
  const c = await browser.newContext({ viewport: { width, height: H[width] }, ...o });
  if (!tv) await c.route(/tradingview/, (r) => r.abort());
  await c.route('**/api/v1/enquiries', (r) => (r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: { 'access-control-allow-origin': S, 'access-control-allow-headers': '*' } }) : reply === 0 ? r.abort() : r.fulfill({ status: reply, contentType: 'application/json', headers: { 'access-control-allow-origin': S, 'access-control-expose-headers': 'Retry-After', ...(reply === 429 ? { 'retry-after': '540' } : {}) }, body: reply === 201 ? '{"status":"received"}' : '{"error":{"code":"x","message":"x","fields":[]}}' })));
  if (seen) await c.addInitScript(() => sessionStorage.setItem('edufex:seen', '1'));
  const p = await c.newPage(); p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message.slice(0, 200)));
  p.on('console', (m) => m.type() === 'error' && !/tradingview|ERR_FAILED|status of 404/i.test(m.text() + m.location().url) && p.errors.push(m.text().slice(0, 200)));
  await p.goto(S + path); return p;
}
const sideways = (p) => p.evaluate(() => { const d = document.documentElement, w = d.clientWidth; return (d.scrollWidth > w ? `page +${d.scrollWidth - w} ` : '') + [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); if (!r.width || r.right <= w + 1 || e.closest('.sr-only')) return false; for (let q = e; q; q = q.parentElement) if (/(clip|hidden|auto)/.test(getComputedStyle(q).overflowX)) return false; return true; }).slice(0, 3).map((e) => e.tagName + '.' + (e.className.baseVal ?? e.className)).join(); });
const done = (p) => p.context().close();

if (what.includes('widths')) for (const [n, path] of Object.entries(pages)) {
  for (const w of Object.keys(H).map(Number)) { const p = await open(w, path, { reducedMotion: 'reduce' }); const r = await sideways(p); if (r || p.errors.length) log('FAIL', n, w, r, p.errors.join(' | ')); await done(p); }
  for (const w of [390, 1440]) { const p = await open(w, path, { reducedMotion: 'reduce' }); await p.waitForTimeout(300); const r = await new Axe({ page: p }).analyze(); log(r.violations.length ? 'FAIL' : 'pass', 'axe', n, w, JSON.stringify(r.violations.map((v) => [v.id, v.nodes.slice(0, 2).map((x) => x.target)]))); await done(p); }
}
if (what.includes('shots')) for (const [n, path] of Object.entries(pages)) for (const w of [1440, 390, 768, 1920, 320]) {
  if (w !== 1440 && w !== 390 && !/home|about|courses$|cboth|contact/.test(n)) continue;
  const p = await open(w, path, { reducedMotion: 'reduce' }); await p.waitForTimeout(700);
  await p.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; await i.decode().catch(() => {}); } });
  await p.screenshot({ path: `${out}${n}-${w}.png` }); await p.screenshot({ path: `${out}${n}-${w}-full.png`, fullPage: true }); await done(p);
}
if (what.includes('loader')) {
  for (const [n, path] of [['home', pages.home], ['night', pages.night], ['cus', pages.cus], ['cboth', pages.cboth], ['coursesus', pages.coursesus]]) for (const w of [1440, 390]) {
    const p = await open(w, path, { seen: false });
    await p.waitForTimeout(50);
    // Replay: put the loader back and hold it at fixed times.
    await p.evaluate(() => { window.setTimeout = () => 0; }); await p.reload({ waitUntil: 'commit' }); await done(p);
    const c = await browser.newContext({ viewport: { width: w, height: H[w] } }); await c.route(/tradingview/, (r) => r.abort());
    await c.addInitScript(() => { const t = window.setTimeout; window.setTimeout = (f, d, ...a) => t(f, d === 1300 ? 1e6 : d, ...a); });
    const q = await c.newPage(); await q.goto(S + path); await q.waitForTimeout(100);
    for (const t of [340, 600, 700, 800, 900, 1000]) { await q.evaluate((t) => document.getAnimations().forEach((a) => { if (a.effect.target.closest('.loader')) { a.pause(); a.currentTime = t; } }), t); await q.screenshot({ path: `${out}loader-${n}-${w}-${t}.png` }); }
    await c.close();
  }
}
if (what.includes('motion')) for (const [n, path] of Object.entries(pages).filter(([k]) => !/disclaimer|terms|refunds|crisk/.test(k))) for (const w of [1440, 390]) {
  const p = await open(w, 'about:blank' && path, { seen: false, tv: /home|night/.test(n) && what.includes('tv') }); await p.goto('about:blank');
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.addInitScript(() => { window.cls = []; window.lcp = 0; window.fr = []; window.long = []; let l = 0;
    sessionStorage.removeItem('edufex:seen');
    new PerformanceObserver((x) => x.getEntries().forEach((e) => { if (!e.hadRecentInput) window.cls.push([+e.value.toFixed(4), Math.round(e.startTime), e.sources.map((s) => s.node?.className || s.node?.nodeName).join()]); })).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((x) => x.getEntries().forEach((e) => { window.lcp = Math.round(e.startTime); window.el = e.element?.tagName + '.' + e.element?.className; })).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((x) => x.getEntries().forEach((e) => window.long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true });
    requestAnimationFrame(function f(t) { if (l) window.fr.push([Math.round(t), Math.round(t - l)]); l = t; requestAnimationFrame(f); }); });
  await p.goto(S + path); await p.waitForTimeout(1600);
  const stat = () => p.evaluate(() => { const a = window.fr.splice(0), f = a.map((x) => x[1]).sort((x, y) => x - y); return { p95: f[Math.floor(f.length * 0.95)], late: a.filter((x) => x[1] > 34).map((x) => x.join(':')).slice(0, 8) }; });
  const loading = await stat(); const long = await p.evaluate(() => window.long.splice(0));
  for (let i = 0; i < 100; i++) { await p.mouse.wheel(0, 110); await p.waitForTimeout(16); }
  const scroll = await stat(), m = await p.evaluate(() => ({ cls: window.cls, lcp: window.lcp, el: window.el }));
  log(n, w, 'scroll', JSON.stringify(scroll), 'loading', JSON.stringify(loading), 'long', JSON.stringify(long), 'cls', m.cls.reduce((a, b) => a + b[0], 0).toFixed(4), JSON.stringify(m.cls.slice(0, 2)), 'lcp', m.lcp, m.el); await done(p);
}
if (what.includes('use')) {
  const shot = (p, n, o) => p.screenshot({ path: `${out}use-${n}.png`, ...o });
  for (const w of [1440, 390]) {
    for (const m of ['india', 'us']) {
      const p = await open(w, '/?market=' + m, { tv: true }); const t = Date.now();
      const ok = await p.waitForSelector('.plot[data-state=ready]', { timeout: 25000 }).then(() => 1, () => 0); log('tv', w, m, ok ? 'ready' : 'no', Date.now() - t, 'ms');
      await p.waitForTimeout(3500); await shot(p, `tv-${m}-${w}`);
      log('plot top', w, m, await p.evaluate(() => Math.round(document.querySelector('.plot').getBoundingClientRect().top)));
      if (m === 'india') {
        await p.click('.company-button'); await p.waitForTimeout(400); await shot(p, `picker-${w}`);
        await p.keyboard.type('zzz'); await p.waitForTimeout(150); await shot(p, `picker-none-${w}`);
        await p.keyboard.press('Control+A'); await p.keyboard.type('jp'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
        log('chose by keyboard', await p.evaluate(() => [document.documentElement.dataset.market, document.activeElement.className, document.querySelector('[role=status]').textContent, document.querySelectorAll('.plot iframe').length]));
        await p.waitForSelector('.plot[data-state=ready]', { timeout: 25000 }).catch(() => {}); await p.click('.move-button'); await p.waitForTimeout(200); await p.mouse.move(5, 700); await shot(p, `moving-${w}`);
      }
      log('errors', p.errors.join(' | ') || 'none'); await done(p);
    }
    // Trade
    const p = await open(w, '/?market=india'); const T = p.locator('.trade'); await T.scrollIntoViewIfNeeded(); await p.evaluate(() => document.querySelector('.trade').scrollIntoView({ block: 'start', behavior: 'instant' })); await p.waitForTimeout(1500); await shot(p, `trade-${w}`);
    const words = () => p.locator('.trade-words').innerText(); log('trade before:', await words());
    const slider = p.locator('.stop-slider'); await p.locator('.trade-side .button').click(); await p.waitForTimeout(600); log('trade after:', await words()); await shot(p, `trade-open-${w}`);
    await p.locator('.trade-side .button').click(); await slider.focus(); await p.keyboard.press('Home'); await p.waitForTimeout(100); await shot(p, `trade-388-${w}`); await p.locator('.trade-side .button').click(); await p.waitForTimeout(500); log('388:', await words());
    await p.locator('.trade .switch label').nth(1).click(); await p.waitForTimeout(400); log('us before:', await words()); await p.locator('.trade-side .button').click(); await p.waitForTimeout(600); log('us after:', await words()); await shot(p, `trade-us-${w}`); await done(p);
    // Courses
    const q = await open(w, '/courses'); for (const [g, v] of [['market', 'India'], ['level', 'Intermediate']]) await q.getByLabel(v, { exact: true }).first().check({ force: true }).catch((e) => log('filter', g, e.message.slice(0, 80)));
    await q.waitForTimeout(400); await shot(q, `filter-${w}`); log('filtered url', q.url()); await done(q);
    // Course weeks
    const k = await open(w, pages.cboth); await k.locator('a[href="#week-4"], a[href="#w4"]').first().click().catch((e) => log('week link', e.message.slice(0, 80))); await k.waitForTimeout(900); await shot(k, `week-${w}`); log('week focus', await k.evaluate(() => document.activeElement.outerHTML.slice(0, 120))); await done(k);
    // Form states
    for (const [name, reply] of [['errors', 201], ['sent', 201], ['limited', 429], ['failed', 500], ['offline', 0]]) {
      const f = await open(w, '/contact', { reply }); const b = f.locator('form button[type=submit]');
      if (name !== 'errors') { await f.getByLabel('Your name').fill('Test visitor'); await f.getByLabel('Email').fill('visitor@example.com'); await f.locator('input[type=checkbox]').check(); }
      await b.click(); await f.waitForTimeout(900); await shot(f, `form-${name}-${w}`); log('form', name, w, await f.evaluate(() => document.activeElement.innerText?.slice(0, 160).replace(/\n/g, ' / '))); await done(f);
    }
  }
  // Focus and hover
  for (const [n, path] of [['home', pages.home], ['night', pages.night], ['cboth', pages.cboth], ['cus', pages.cus], ['contact', pages.contact]]) {
    const p = await open(1440, path); const seen = [];
    for (let i = 0; i < 60; i++) { await p.keyboard.press('Tab'); const r = await p.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const box = a.closest('label') && getComputedStyle(a).opacity === '0' ? a.closest('label') : a, c = getComputedStyle(box); let g = box, bg = 'rgba(0, 0, 0, 0)'; while (g && bg === 'rgba(0, 0, 0, 0)') { g = g.parentElement; bg = g ? getComputedStyle(g).backgroundColor : ''; } return [(a.getAttribute('aria-label') || a.textContent || a.name || a.id).trim().slice(0, 30), c.outlineStyle, c.outlineWidth, c.outlineColor, bg]; }); if (r) seen.push(r); }
    log('focus', n, 'no outline:', JSON.stringify(seen.filter((s) => s[1] === 'none' || s[3] === s[4]).map((s) => s))); await done(p);
  }
}
await browser.close();
