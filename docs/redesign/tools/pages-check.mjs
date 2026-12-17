// Screenshots and checks for page-*.html. Run: node docs/redesign/tools/pages-check.mjs [shots|check] [name filter]
import { createRequire } from 'node:module';
const here = new URL('..', import.meta.url).pathname;
const load = createRequire(here + '../../e2e/');
const { chromium, firefox } = load('playwright'), Axe = load('@axe-core/playwright').default;
const [, , what = 'shots check', only = '.'] = process.argv, re = new RegExp(only);
const ok = (name, pass, extra = '') => console.log(pass ? 'PASS' : 'FAIL', name, pass ? '' : extra);
// name: [file, query, full page]
const shots = { about: ['about', '', 1], courses: ['courses', '', 1], 'courses-us': ['courses', '?market=us&hours=2'], 'courses-india': ['courses', '?market=india&level=beginner'], 'courses-none': ['courses', '?nomatch'], course: ['course', '', 1], 'course-india': ['course-india', ''], 'course-us': ['course-us', ''], contact: ['contact', '', 1], 'contact-errors': ['contact', '?state=errors', 1], 'contact-sent': ['contact', '?state=sent', 1], 'contact-failed': ['contact', '?state=failed', 1], 404: ['404', ''], error: ['error', ''], legal: ['legal', ''] };
const browser = await chromium.launch({ channel: 'chromium' });
const open = async (width, file, query = '', o = {}) => {
  const p = await (await browser.newContext({ viewport: { width, height: width < 700 ? 844 : 900 }, reducedMotion: 'reduce', ...o })).newPage();
  p.errors = []; p.on('pageerror', (x) => p.errors.push(x.message));
  await p.goto('file://' + here + `page-${file}.html${query}`); return p;
};
const sideways = (p) => p.evaluate(() => {
  const d = document.documentElement, w = d.clientWidth;
  const out = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); if (!r.width || r.right <= w + 1 || e.closest('.sr')) return false; for (let q = e; q; q = q.parentElement) if (/(clip|hidden|auto)/.test(getComputedStyle(q).overflowX)) return false; return true; }).map((e) => e.tagName + '.' + e.className);
  return d.scrollWidth > w || out.length ? JSON.stringify([d.scrollWidth - w, out.slice(0, 5)]) : '';
});
if (what.includes('shots')) for (const [name, [file, query, full]] of Object.entries(shots).filter(([n]) => re.test(n))) for (const width of [1440, 390]) {
  const p = await open(width, file, query); await p.waitForTimeout(150);
  await p.screenshot({ path: `${here}page-${name}-${width}.png`, fullPage: !!full }); await p.context().close();
}
if (what.includes('check')) {
  const files = ['about', 'courses', 'course', 'course-india', 'course-us', 'contact', '404', 'error', 'legal'].filter((f) => re.test(f));
  for (const f of files) {
    for (const width of [320, 390, 768, 1024, 1440, 1920]) { const p = await open(width, f), r = await sideways(p); if (r || p.errors.length) ok(`${f} ${width}`, false, r + p.errors); await p.context().close(); }
    for (const width of [390, 1440]) { const p = await open(width, f), r = await new Axe({ page: p }).analyze(); ok(`axe ${f} ${width}`, !r.violations.length, JSON.stringify(r.violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => n.target)]))); await p.context().close(); }
    const n = await open(1440, f, '', { javaScriptEnabled: false }); ok(`${f} without JavaScript`, await n.isVisible('h1') && !(await n.isVisible('.ld').catch(() => false))); await n.context().close();
  }
  if (re.test('courses')) for (const [q, n] of [['?market=us&hours=2', 3], ['?market=india&level=beginner', 2], ['?level=intermediate', 3], ['?nomatch', 0]]) { const p = await open(1440, 'courses', q), r = await new Axe({ page: p }).analyze(), s = await p.evaluate(() => [document.querySelectorAll('.band:not([hidden])').length, [...document.querySelectorAll('.filt label:has(:checked)')].every((l) => getComputedStyle(l).backgroundColor === 'rgb(42, 15, 24)')]); ok(`courses ${q}`, !r.violations.length && s[0] === n && s[1], JSON.stringify([s, r.violations.map((v) => [v.id, v.nodes[0].target])])); await p.context().close(); }
  if (re.test('contact')) for (const s of ['errors', 'sent', 'limited', 'failed']) { const p = await open(390, 'contact', '?state=' + s), r = await new Axe({ page: p }).analyze(); ok(`axe contact ${s}`, !r.violations.length, JSON.stringify(r.violations.map((v) => [v.id, v.nodes[0].target]))); ok(`focus moves, ${s}`, await p.evaluate(() => document.activeElement.id === 'sum' || document.activeElement.className === 'sent')); await p.context().close(); }
  const big = await firefox.launch({ firefoxUserPrefs: { 'font.size.variable.x-western': 32 } });
  for (const f of files) for (const width of [320, 390, 1440]) { const p = await big.newPage({ viewport: { width, height: 900 } }); await p.goto('file://' + here + `page-${f}.html`); const r = await sideways(p); ok(`200% text ${f} ${width}`, !r, r); await p.close(); }
  await big.close();
}
await browser.close();
