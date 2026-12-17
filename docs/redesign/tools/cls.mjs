// Scratch probe for the gate: the contact strip and the tablet note.
import { createRequire } from 'node:module';
const { chromium } = createRequire(new URL('../../../e2e/', import.meta.url).pathname)('playwright');
const b = await chromium.launch({ channel: 'chromium' });
for (const w of [768, 1440, 1600, 1920]) { const p = await b.newPage({ viewport: { width: w, height: 1000 } }); await p.goto('http://localhost:3000/contact'); console.log(w, await p.evaluate(() => [...document.querySelectorAll('.day-band *')].map((e) => { const r = document.createRange(); r.selectNodeContents(e); return (e.className || e.tagName) + ':' + e.textContent.slice(0, 12) + '@' + Math.round(r.getBoundingClientRect().left) + '/' + Math.round(e.getBoundingClientRect().left); }).join(' | '))); await p.close(); }
for (const m of ['india', 'us']) for (const w of [768, 1023]) { const p = await b.newPage({ viewport: { width: w, height: 1000 } }); await p.goto('http://localhost:3000/?market=' + m); const t = () => p.evaluate(() => Math.round(document.querySelector('.plot').getBoundingClientRect().top)); const a = await t(); await p.addStyleTag({ content: '@media (48rem <= width < 64rem) { .chart-note { flex-basis: 100% !important; } }' }); console.log(m, w, a, '->', await t()); await p.close(); }
await b.close();
